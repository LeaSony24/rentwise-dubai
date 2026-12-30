
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => () => {},
  Link: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

import { RenewalStateProvider, useRenewalState } from "@/components/renewal-state";
import { DocumentUpload } from "@/components/upload/document-upload";
import { ReviewExtracted } from "@/components/review/review-extracted";
import { AssessmentDashboard } from "@/components/assessment/assessment-dashboard";
import { SYNTHETIC_EXTRACTION } from "@/lib/review-fields";
import { reviewAssessment } from "@/lib/review-assessment";

let current: ReturnType<typeof useRenewalState> | null = null;

function Flow() {
  const [page, setPage] = useState("upload");
  current = useRenewalState();

  return (
    <>
      <button onClick={() => setPage("upload")}>Upload step</button>
      <button onClick={() => setPage("review")}>Review step</button>
      <button onClick={() => setPage("assessment")}>Assessment step</button>
      {page === "upload" ? (
        <DocumentUpload />
      ) : page === "review" ? (
        <ReviewExtracted />
      ) : (
        <AssessmentDashboard />
      )}
    </>
  );
}

function store() {
  if (!current) throw new Error("Provider not mounted");
  return current;
}

function start() {
  render(
    <RenewalStateProvider>
      <Flow />
    </RenewalStateProvider>
  );
}

afterEach(() => {
  current = null;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Shared renewal state", () => {
  it("retains both exact PDF File objects across step unmounts", () => {
    vi.useFakeTimers();
    start();

    const agreement = new File(["agreement"], "agreement.pdf", {
      type: "application/pdf",
    });
    const notice = new File(["notice"], "notice.pdf", {
      type: "application/pdf",
    });

    fireEvent.change(screen.getByLabelText("Upload tenancy agreement PDF"), {
      target: { files: [agreement] },
    });
    fireEvent.change(screen.getByLabelText("Upload rental renewal notice PDF"), {
      target: { files: [notice] },
    });

    act(() => vi.advanceTimersByTime(1200));

    fireEvent.click(screen.getByRole("button", { name: "Review step" }));
    expect(store().agreement).toBe(agreement);
    expect(store().notice).toBe(notice);

    fireEvent.click(screen.getByRole("button", { name: "Assessment step" }));
    expect(store().agreement).toBe(agreement);
    expect(store().notice).toBe(notice);

    fireEvent.click(screen.getByRole("button", { name: "Upload step" }));
    expect(screen.getByText("agreement.pdf")).toBeInTheDocument();
    expect(screen.getByText("notice.pdf")).toBeInTheDocument();
  });

  it("preserves extraction, edits and confirmed snapshots for assessment", async () => {
    const validExtraction = {
      ...SYNTHETIC_EXTRACTION,
      tenantNameNotice: SYNTHETIC_EXTRACTION.tenantNameAgreement,
      propertyAddressNotice: SYNTHETIC_EXTRACTION.propertyAddressAgreement,
    };

    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        extraction_validation: { validation_passed: true },
        status: "draft_ready",
        draft: "Draft for tenant review only.",
        requires_tenant_approval: true,
      }),
    } as Response);

    start();

    act(() => {
      store().setAgreement(
        new File(["agreement"], "agreement.pdf", { type: "application/pdf" })
      );
      store().setNotice(
        new File(["notice"], "notice.pdf", { type: "application/pdf" })
      );
      store().setExtractedValues(validExtraction);
    });

    fireEvent.click(screen.getByRole("button", { name: "Review step" }));

    fireEvent.change(
      screen.getByLabelText("Tenant name (from tenancy agreement)"),
      { target: { value: "Edited Tenant" } }
    );
    fireEvent.change(
      screen.getByLabelText("Tenant name (from renewal notice)"),
      { target: { value: "Edited Tenant" } }
    );
    fireEvent.change(screen.getByLabelText("Proposed annual rent"), {
      target: { value: "125000" },
    });

    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(
      screen.getByRole("button", { name: "Confirm Information" })
    );

    await waitFor(() => expect(store().confirmed).toBe(true));

    fireEvent.click(screen.getByRole("button", { name: "Assessment step" }));

    expect(store().extractedValues?.proposedAnnualRent).toBe("110000");
    expect(store().values.proposedAnnualRent).toBe("125000");
    expect(store().confirmedValues?.tenantNameAgreement).toBe("Edited Tenant");
    expect(store().reviewed).toBe(true);
    expect(store().confirmed).toBe(true);

    expect(
      screen.getByRole("heading", { name: "Edited Tenant" })
    ).toBeInTheDocument();
    expect(screen.getAllByText("AED 125,000").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "Review step" }));

    expect(screen.getByLabelText("Proposed annual rent")).toHaveValue("125000");
    expect(screen.getByRole("checkbox")).toBeChecked();
  });

  it("editing a field resets confirmation and removes the old assessment snapshot", () => {
    start();

    act(() => {
      store().setExtractedValues(SYNTHETIC_EXTRACTION);
    });
    act(() => store().setReviewed(true));
    act(() => store().confirm());

    expect(store().confirmed).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Review step" }));
    fireEvent.change(screen.getByLabelText("Current annual rent"), {
      target: { value: "99000" },
    });

    expect(store().confirmed).toBe(false);
    expect(store().confirmedValues).toBeNull();
    expect(store().values.currentAnnualRent).toBe("99000");
  });

  it("starts empty and does not substitute synthetic values or infer missing assessment inputs", () => {
    start();

    expect(store().extractedValues).toBeNull();
    expect(store().values.tenantNameAgreement).toBeNull();
    expect(store().confirmedValues).toBeNull();

    expect(reviewAssessment(null).currentAnnualRent).toBeNull();
    expect(reviewAssessment(SYNTHETIC_EXTRACTION).monthlyIncome).toBeNull();
    expect(reviewAssessment(SYNTHETIC_EXTRACTION).tenantDeadline).toBeNull();
  });

  it("changing a source PDF invalidates stale extraction and confirmation", () => {
    start();

    act(() => store().setExtractedValues(SYNTHETIC_EXTRACTION));
    act(() => store().setReviewed(true));
    act(() => store().confirm());

    act(() => {
      store().setAgreement(new File(["new"], "replacement.pdf"));
    });

    expect(store().extractedValues).toBeNull();
    expect(store().values.currentAnnualRent).toBeNull();
    expect(store().reviewed).toBe(false);
    expect(store().confirmedValues).toBeNull();
  });

  it("does not allow confirmation before review and clears it when review is unchecked", () => {
    start();

    act(() => store().confirm());
    expect(store().confirmed).toBe(false);

    act(() => store().setReviewed(true));
    act(() => store().confirm());
    expect(store().confirmed).toBe(true);

    act(() => store().setReviewed(false));
    expect(store().confirmedValues).toBeNull();
  });
});
