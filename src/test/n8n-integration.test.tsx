import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const navigateMock = vi.fn();
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigateMock,
  Link: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

import { RenewalStateProvider, useRenewalState } from "@/components/renewal-state";
import { ReviewExtracted } from "@/components/review/review-extracted";
import { AssessmentDashboard } from "@/components/assessment/assessment-dashboard";
import { SYNTHETIC_EXTRACTION } from "@/lib/review-fields";
import { buildRenewalFormData, parseRenewalBackendResponse } from "@/lib/renewal-api";
import { EMPTY_FINANCIAL_VALUES } from "@/lib/review-assessment";

describe("monthly rent submission", () => {
  it.each([
    ["120000", "10000.00"],
    ["110000", "9166.67"],
    ["120,000", "10000.00"],
    ["0", "0.00"],
    [null, ""],
    ["", ""],
    ["invalid", ""],
  ])("divides proposed annual rent %s by 12 without estimating missing values", (annual, expected) => {
    const form = buildRenewalFormData({
      agreement: new File(["agreement"], "agreement.pdf", { type: "application/pdf" }),
      notice: new File(["notice"], "notice.pdf", { type: "application/pdf" }),
      values: { ...SYNTHETIC_EXTRACTION, currentAnnualRent: "60000", proposedAnnualRent: annual },
      financial: EMPTY_FINANCIAL_VALUES,
    });
    expect(form.get("monthly_rent")).toBe(expected);
  });
});

let current: ReturnType<typeof useRenewalState> | null = null;
function Flow() {
  const [page, setPage] = useState("review");
  current = useRenewalState();
  return <>
    <button onClick={() => setPage("review")}>Review step</button>
    <button onClick={() => setPage("assessment")}>Assessment step</button>
    {page === "review" ? <ReviewExtracted /> : <AssessmentDashboard />}
  </>;
}
function store() {
  if (!current) throw new Error("Provider not mounted");
  return current;
}
function response(payload: unknown, ok = true): Response {
  return { ok, json: async () => payload } as Response;
}
const validPayload = {
  extraction_validation: { validation_passed: true },
  status: "assessment_ready",
};

const MATCHING_SYNTHETIC_EXTRACTION = {
  ...SYNTHETIC_EXTRACTION,
  propertyAddressNotice: SYNTHETIC_EXTRACTION.propertyAddressAgreement,
};

describe("mandatory draft response contract", () => {
  const complete = {
    status: "draft_ready",
    extraction_validation: { validation_passed: true },
    extracted_data: { proposed_annual_rent: 84000 },
    draft: "Tenant must review this draft.",
    requires_tenant_approval: true,
  };

  it("accepts only a complete explicitly validated draft and maps extracted_data", () => {
    expect(parseRenewalBackendResponse(complete)).toMatchObject({
      status: "draft_ready", validationPassed: true,
      draft: complete.draft, requiresTenantApproval: true,
      extractedValues: { proposedAnnualRent: "84000" },
    });
  });

  it("maps production mismatch aliases and explicit validation checks", () => {
    const result = parseRenewalBackendResponse({
      status: "needs_review",
      extraction_validation: {
        validation_passed: false,
        checks: { tenant_names_match: false, property_addresses_match: true },
      },
      extracted_data: {
        tenant_name: "Sam Tenant (fictional)",
        agreement_tenant_name: "Sam Tenant (fictional)",
        notice_tenant_name: "Alex Tenant (fictional)",
        property_address: "Apartment 1204, Example Tower",
        agreement_property_address: "Apartment 1204, Example Tower",
        notice_property_address: "Apartment 1204, Example Tower",
      },
    });
    expect(result.extractedValues).toMatchObject({
      tenantNameAgreement: "Sam Tenant (fictional)",
      tenantNameNotice: "Alex Tenant (fictional)",
      propertyAddressAgreement: "Apartment 1204, Example Tower",
      propertyAddressNotice: "Apartment 1204, Example Tower",
    });
    expect(result.validationIssues).toContain("Validation check failed: the tenant names do not match.");
    expect(result.draft).toBeNull();
  });

  it.each([
    ["false validation", { extraction_validation: { validation_passed: false } }],
    ["missing validation", { extraction_validation: null }],
    ["string validation", { extraction_validation: { validation_passed: "true" } }],
    ["wrong validation shape", { extraction_validation: null, validationPassed: true }],
    ["wrong status", { status: "assessment_ready" }],
    ["missing status", { status: null }],
    ["false approval flag", { requires_tenant_approval: false }],
    ["missing approval flag", { requires_tenant_approval: null }],
    ["string approval flag", { requires_tenant_approval: "true" }],
    ["empty draft", { draft: " " }],
  ])("blocks draft acceptance for %s", (_label, override) => {
    expect(parseRenewalBackendResponse({ ...complete, ...override }).draft).toBeNull();
  });
});

describe("n8n renewal submission", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    render(<RenewalStateProvider><Flow /></RenewalStateProvider>);
    act(() => {
      store().setAgreement(new File(["agreement"], "agreement.pdf", { type: "application/pdf" }));
      store().setNotice(new File(["notice"], "notice.pdf", { type: "application/pdf" }));
      store().setExtractedValues(MATCHING_SYNTHETIC_EXTRACTION);
      store().setReviewed(true);
    });
  });
  afterEach(() => {
    current = null;
    navigateMock.mockReset();
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  it("opens the assessment for a successful matching-document response with tenant data", async () => {
    fetchMock.mockResolvedValue(response(validPayload));
    fireEvent.change(screen.getByLabelText("Proposed annual rent"), { target: { value: "120000" } });
    fireEvent.change(screen.getByLabelText("Monthly take-home income"), { target: { value: "30000" } });
    fireEvent.change(screen.getByLabelText("Renewal decision deadline"), { target: { value: "2027-02-28" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm Information" }));

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith({ to: "/assessment" }));
    expect(store().confirmed).toBe(true);
    expect(store().confirmedFinancialValues?.monthlyTakeHomeIncome).toBe("30000");
    const body = fetchMock.mock.calls[0]?.[1]?.body as FormData;
    expect(body.get("tenancy_agreement")).toBe(store().agreement);
    expect(body.get("renewal_notice")).toBe(store().notice);
    expect(body.get("monthly_take_home_income")).toBe("30000");
    expect(body.get("monthly_rent")).toBe("10000.00");
    expect(store().confirmedValues?.proposedAnnualRent).toBe("120000");
    expect(body.get("deadline_date")).toBe("2027-02-28");
    expect(body.get("assessment_date")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("keeps mismatched documents on review, shows extraction and issues, and rejects the draft", async () => {
    fetchMock.mockResolvedValue(response({
      extraction_validation: {
        validation_passed: false,
        checks: { tenant_names_match: false, property_addresses_match: true },
      },
      extracted_data: {
        agreement_tenant_name: "Sam Tenant (fictional)",
        notice_tenant_name: "Alex Tenant (fictional)",
        agreement_property_address: "Apartment 1204, Example Tower",
        notice_property_address: "Apartment 1204, Example Tower",
      },
      status: "needs_review",
      draft: "This draft must not be accepted.",
    }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm Information" }));

    await screen.findByText("The documents need further review");
    expect(screen.getByText("Validation check failed: the tenant names do not match.")).toBeInTheDocument();
    expect(screen.getByText("The tenant name differs between the two documents.")).toBeInTheDocument();
    expect(screen.getByLabelText("Tenant name (from tenancy agreement)")).toHaveValue("Sam Tenant (fictional)");
    expect(screen.getByLabelText("Tenant name (from renewal notice)")).toHaveValue("Alex Tenant (fictional)");
    expect(navigateMock).not.toHaveBeenCalled();
    expect(store().confirmed).toBe(false);
    expect(store().backendResult).toBeNull();
    expect(screen.queryByText("This draft must not be accepted.")).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /I have reviewed/ })).not.toBeChecked();
  });

  it("treats missing validation data as a failure and does not open the assessment", async () => {
    fetchMock.mockResolvedValue(response({
      status: "draft_ready",
      message: "Your negotiation message is ready for review.",
      draft: "Unvalidated draft",
      requires_tenant_approval: true,
    }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm Information" }));

    await screen.findByText(/did not return document validation results/);
    expect(navigateMock).not.toHaveBeenCalled();
    expect(store().confirmed).toBe(false);
    expect(store().backendResult).toBeNull();
    expect(screen.queryByText("Unvalidated draft")).not.toBeInTheDocument();
  });

  it("shows an HTTP 500 error without reporting a successful assessment", async () => {
    fetchMock.mockResolvedValue(response({ error: { message: "The assessment service could not process your documents. Please try again." } }, false));
    fireEvent.click(screen.getByRole("button", { name: "Confirm Information" }));

    await screen.findByText(/could not process your documents/);
    expect(navigateMock).not.toHaveBeenCalled();
    expect(store().confirmed).toBe(false);
  });

  it.each([false, null, "true"])("blocks draft_ready without an explicit true approval flag (%s)", async (flag) => {
    fetchMock.mockResolvedValue(response({
      extraction_validation: { validation_passed: true },
      status: "draft_ready",
      draft: "Do not display this draft.",
      ...(flag === null ? {} : { requires_tenant_approval: flag }),
    }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm Information" }));
    await screen.findByText("The documents need further review");
    expect(navigateMock).not.toHaveBeenCalled();
    expect(store().confirmed).toBe(false);
    expect(store().backendResult).toBeNull();
    expect(screen.queryByText("Do not display this draft.")).not.toBeInTheDocument();
  });

  it("prevents state updates from bypassing validation and tenant approval", () => {
    act(() => {
      store().setBackendResult({
        status: "draft_ready", validationPassed: false, validationIssues: [],
        extractedValues: null, draft: "Rejected draft", requiresTenantApproval: true,
      });
      store().setDraftApproved(true);
    });
    expect(store().backendResult?.draft).toBeNull();
    expect(store().draftApproved).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Assessment step" }));
    expect(screen.queryByText("Rejected draft")).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: /I approve this negotiation draft/ })).not.toBeInTheDocument();
  });

  it("shows a network failure without reporting a successful assessment", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    fireEvent.click(screen.getByRole("button", { name: "Confirm Information" }));

    await screen.findByText(/We couldn't reach the assessment service/);
    expect(navigateMock).not.toHaveBeenCalled();
    expect(store().confirmed).toBe(false);
  });

  it("marks a negotiation draft unapproved until explicit tenant approval", async () => {
    fetchMock.mockResolvedValue(response({
      extraction_validation: { validation_passed: true },
      status: "draft_ready",
      draft: "Dear landlord, please consider my renewal proposal.",
      requires_tenant_approval: true,
    }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm Information" }));
    await waitFor(() => expect(navigateMock).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "Assessment step" }));

    expect(screen.getByText(/Unapproved draft — tenant approval required/)).toBeInTheDocument();
    expect(screen.getByText("Dear landlord, please consider my renewal proposal.")).toBeInTheDocument();
    const approval = screen.getByRole("checkbox", { name: /I approve this negotiation draft/ });
    expect(approval).not.toBeChecked();
    expect(screen.queryByRole("button", { name: /send|share/i })).not.toBeInTheDocument();
    fireEvent.click(approval);
    expect(approval).toBeChecked();
    expect(store().draftApproved).toBe(true);
    expect(screen.getByText(/Approved by the tenant/)).toBeInTheDocument();
  });

  const draftPayload = {
    extraction_validation: { validation_passed: true },
    status: "draft_ready",
    draft: "Original AI draft.",
    requires_tenant_approval: true,
  };
  const draftBox = () => screen.getByLabelText(/Review and edit your draft/);
  const approvalBox = () => screen.getByRole("checkbox", { name: /I approve this negotiation draft/ });
  async function openDraft() {
    fetchMock.mockResolvedValue(response(draftPayload));
    fireEvent.click(screen.getByRole("button", { name: "Confirm Information" }));
    await waitFor(() => expect(navigateMock).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "Assessment step" }));
  }

  it("submits the corrected review values from the review page", async () => {
    fireEvent.change(screen.getByLabelText("Landlord name"), { target: { value: "Corrected Landlord LLC" } });
    fireEvent.change(screen.getByLabelText("Proposed annual rent"), { target: { value: "108000" } });
    fireEvent.change(screen.getByLabelText("Negotiation target annual rent (optional)"), { target: { value: "104000" } });
    fetchMock.mockResolvedValue(response(validPayload));
    fireEvent.click(screen.getByRole("button", { name: "Confirm Information" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const body = (fetchMock.mock.calls[0] as [string, RequestInit])[1].body as FormData;
    expect(body.get("confirmed_landlord_name")).toBe("Corrected Landlord LLC");
    expect(body.get("confirmed_proposed_annual_rent")).toBe("108000");
    expect(body.get("negotiation_target_annual_rent")).toBe("104000");
    expect(body.get("monthly_rent")).toBe("9000.00");
  });

  it("clears approval as soon as the tenant edits the draft", async () => {
    await openDraft();
    fireEvent.click(approvalBox());
    expect(store().draftApproved).toBe(true);
    fireEvent.change(draftBox(), { target: { value: "Edited by the tenant." } });
    expect(store().draftApproved).toBe(false);
    expect(approvalBox()).not.toBeChecked();
    expect(screen.getByText(/Unapproved draft — tenant approval required/)).toBeInTheDocument();
    expect(screen.queryByText(/Approved by the tenant/)).not.toBeInTheDocument();
  });

  it("keeps the edited draft and its approval together when moving between pages", async () => {
    await openDraft();
    fireEvent.change(draftBox(), { target: { value: "Edited by the tenant." } });
    fireEvent.click(screen.getByRole("button", { name: "Review step" }));
    fireEvent.click(screen.getByRole("button", { name: "Assessment step" }));
    expect(draftBox()).toHaveValue("Edited by the tenant.");
    expect(approvalBox()).not.toBeChecked();

    fireEvent.click(approvalBox());
    fireEvent.click(screen.getByRole("button", { name: "Review step" }));
    fireEvent.click(screen.getByRole("button", { name: "Assessment step" }));
    expect(draftBox()).toHaveValue("Edited by the tenant.");
    expect(approvalBox()).toBeChecked();
    expect(screen.getByText(/Approved by the tenant/)).toBeInTheDocument();
  });

  it("resets approval when the original AI draft replaces an edited draft", async () => {
    await openDraft();
    fireEvent.change(draftBox(), { target: { value: "Edited by the tenant." } });
    fireEvent.click(approvalBox());
    fireEvent.click(screen.getByRole("button", { name: /Restore original draft/ }));
    expect(draftBox()).toHaveValue("Original AI draft.");
    expect(store().draftApproved).toBe(false);

    fireEvent.change(draftBox(), { target: { value: "Edited again." } });
    fireEvent.click(approvalBox());
    act(() => store().setBackendResult({
      status: "draft_ready", validationPassed: true, validationIssues: [],
      extractedValues: null, draft: "New AI draft.", requiresTenantApproval: true,
    }));
    expect(draftBox()).toHaveValue("New AI draft.");
    expect(store().draftApproved).toBe(false);
  });

  it("cannot approve an emptied draft and never offers sending or sharing", async () => {
    await openDraft();
    fireEvent.change(draftBox(), { target: { value: "   " } });
    expect(approvalBox()).toBeDisabled();
    act(() => store().setDraftApproved(true));
    expect(store().draftApproved).toBe(false);
    expect(screen.queryByRole("button", { name: /send|share/i })).not.toBeInTheDocument();
  });

  it("prevents duplicate submissions while the first request is processing", async () => {
    let resolveRequest!: (value: Response) => void;
    fetchMock.mockReturnValue(new Promise<Response>((resolve) => { resolveRequest = resolve; }));
    const button = screen.getByRole("button", { name: "Confirm Information" });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: /Assessing Documents/ })).toBeDisabled();
    await act(async () => { resolveRequest(response(validPayload)); });
    await waitFor(() => expect(store().confirmed).toBe(true));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
