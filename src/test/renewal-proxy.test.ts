// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { handleRenewalAssessmentRequest } from "@/lib/renewal-proxy";
import { parseRenewalBackendResponse, submitRenewalAssessment } from "@/lib/renewal-api";
import { SYNTHETIC_EXTRACTION } from "@/lib/review-fields";
import { EMPTY_FINANCIAL_VALUES } from "@/lib/review-assessment";

const ENV = { N8N_RENEWAL_WEBHOOK_URL: "https://n8n.example.test/webhook/renewal" };

function request(): Request {
  const form = new FormData();
  form.append("tenancy_agreement", new File(["agreement"], "agreement.pdf", { type: "application/pdf" }));
  form.append("renewal_notice", new File(["notice"], "notice.pdf", { type: "application/pdf" }));
  form.append("monthly_take_home_income", "30000");
  form.append("monthly_rent", "9166.67");
  form.append("utilities", "900");
  form.append("internet", "400");
  form.append("commute", "1200");
  form.append("school", "");
  form.append("other_essentials", "3000");
  form.append("deadline_date", "2027-02-28");
  form.append("assessment_date", "2026-12-11");
  return new Request("http://localhost/api/renewal-assessment", { method: "POST", body: form });
}

describe("server-side n8n proxy", () => {
  it("forwards both PDFs and all assessment fields and normalizes a successful response", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      extraction_validation: { validation_passed: true },
      status: "draft_ready",
      draft: "Tenant review required",
      requires_tenant_approval: true,
    }), { status: 200 }));
    const result = await handleRenewalAssessmentRequest(request(), ENV, fetchMock);

    expect(result.status).toBe(200);
    expect(result.headers.get("cache-control")).toBe("no-store");
    expect(parseRenewalBackendResponse(await result.json())).toMatchObject({ validationPassed: true, status: "draft_ready", requiresTenantApproval: true });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(ENV.N8N_RENEWAL_WEBHOOK_URL);
    expect(init.redirect).toBe("manual");
    const body = init.body as FormData;
    expect((body.get("tenancy_agreement") as File).name).toBe("agreement.pdf");
    expect((body.get("renewal_notice") as File).name).toBe("notice.pdf");
    expect(await (body.get("tenancy_agreement") as File).text()).toBe("agreement");
    expect(await (body.get("renewal_notice") as File).text()).toBe("notice");
    expect(body.get("monthly_take_home_income")).toBe("30000");
    expect(body.get("monthly_rent")).toBe("9166.67");
    expect(body.get("school")).toBe("");
    expect(body.get("utilities")).toBe("900");
    expect(body.get("internet")).toBe("400");
    expect(body.get("commute")).toBe("1200");
    expect(body.get("other_essentials")).toBe("3000");
    expect(body.get("deadline_date")).toBe("2027-02-28");
    expect(body.get("assessment_date")).toBe("2026-12-11");
  });

  it("round-trips the documented response through the proxy and browser parser without live requests", async () => {
    const upstream = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      status: "draft_ready",
      extraction_validation: { validation_passed: true },
      extracted_data: { proposed_annual_rent: "84000" },
      draft: "Review before approving.", requires_tenant_approval: true,
    })));
    const localFetch: typeof fetch = async (_url, init) => handleRenewalAssessmentRequest(
      new Request("http://localhost/api/renewal-assessment", init), ENV, upstream,
    );
    const result = await submitRenewalAssessment({
      agreement: new File(["original agreement"], "agreement.pdf", { type: "application/pdf" }),
      notice: new File(["original notice"], "notice.pdf", { type: "application/pdf" }),
      values: SYNTHETIC_EXTRACTION, financial: EMPTY_FINANCIAL_VALUES,
    }, localFetch);
    expect(result).toMatchObject({
      validationPassed: true, status: "draft_ready", draft: "Review before approving.",
      requiresTenantApproval: true, extractedValues: { proposedAnnualRent: "84000" },
    });
    expect(upstream).toHaveBeenCalledTimes(1);
  });

  it("forwards corrected review values, not the originally extracted ones, to n8n", async () => {
    const upstream = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      status: "draft_ready", extraction_validation: { validation_passed: true },
      draft: "Review before approving.", requires_tenant_approval: true,
    })));
    const localFetch: typeof fetch = async (_url, init) => handleRenewalAssessmentRequest(
      new Request("http://localhost/api/renewal-assessment", init), ENV, upstream,
    );
    await submitRenewalAssessment({
      agreement: new File(["original agreement"], "agreement.pdf", { type: "application/pdf" }),
      notice: new File(["original notice"], "notice.pdf", { type: "application/pdf" }),
      values: {
        ...SYNTHETIC_EXTRACTION,
        tenantNameAgreement: " Corrected Tenant ", landlordName: "Corrected Landlord",
        propertyAddressAgreement: "Unit 9, Corrected Tower", currentAnnualRent: "80,000", proposedAnnualRent: "84000",
      },
      financial: { ...EMPTY_FINANCIAL_VALUES, negotiationTargetAnnualRent: "82000" },
    }, localFetch);
    const body = (upstream.mock.calls[0] as [string, RequestInit])[1].body as FormData;
    expect(body.get("confirmed_tenant_name")).toBe("Corrected Tenant");
    expect(body.get("confirmed_landlord_name")).toBe("Corrected Landlord");
    expect(body.get("confirmed_property_address")).toBe("Unit 9, Corrected Tower");
    expect(body.get("confirmed_current_annual_rent")).toBe("80000");
    expect(body.get("confirmed_proposed_annual_rent")).toBe("84000");
    expect(body.get("confirmed_currency")).toBe("AED");
    expect(body.get("negotiation_target_annual_rent")).toBe("82000");
    expect(body.get("monthly_rent")).toBe("7000.00");
  });

  it("sends a blank negotiation target when the tenant gave none, never an invented one", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: "assessment_ready", extraction_validation: { validation_passed: true } })));
    await handleRenewalAssessmentRequest(request(), ENV, fetchMock);
    const body = (fetchMock.mock.calls[0] as [string, RequestInit])[1].body as FormData;
    expect(body.get("negotiation_target_annual_rent")).toBe("");
    expect(body.get("confirmed_tenant_name")).toBe("");
  });

  it("rejects an invalid confirmed amount before calling n8n", async () => {
    const req = request();
    const form = await req.formData();
    form.set("negotiation_target_annual_rent", "about 80k");
    const fetchMock = vi.fn();
    const result = await handleRenewalAssessmentRequest(new Request("http://localhost/api/renewal-assessment", { method: "POST", body: form }), ENV, fetchMock);
    expect(result.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns an error for an n8n HTTP 500 response", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("failure", { status: 500 }));
    const result = await handleRenewalAssessmentRequest(request(), ENV, fetchMock);
    expect(result.status).toBe(502);
    expect(await result.json()).toMatchObject({ error: { message: expect.stringContaining("could not process") } });
  });

  it("returns an error for a network failure", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("connection failed"));
    const result = await handleRenewalAssessmentRequest(request(), ENV, fetchMock);
    expect(result.status).toBe(502);
    expect(await result.json()).toMatchObject({ error: { message: expect.stringContaining("couldn't reach") } });
  });

  it("returns an error for invalid JSON", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("not-json", { status: 200 }));
    const result = await handleRenewalAssessmentRequest(request(), ENV, fetchMock);
    expect(result.status).toBe(502);
    expect(await result.json()).toMatchObject({ error: { message: expect.stringContaining("invalid response") } });
  });

  it("passes through missing validation as unvalidated, never as success", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: "draft_ready" }), { status: 200 }));
    const result = await handleRenewalAssessmentRequest(request(), ENV, fetchMock);
    expect(result.status).toBe(200);
    expect(parseRenewalBackendResponse(await result.json())).toMatchObject({ validationPassed: null, draft: null });
  });

  it("rejects invalid PDFs before calling n8n", async () => {
    const form = new FormData();
    form.append("tenancy_agreement", new File(["image"], "image.png", { type: "image/png" }));
    form.append("renewal_notice", new File(["notice"], "notice.pdf", { type: "application/pdf" }));
    const fetchMock = vi.fn();
    const result = await handleRenewalAssessmentRequest(new Request("http://localhost/api/renewal-assessment", { method: "POST", body: form }), ENV, fetchMock);
    expect(result.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
