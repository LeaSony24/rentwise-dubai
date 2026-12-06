import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const navigateMock = vi.fn();
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigateMock }));

import { DocumentUpload } from "@/components/upload/document-upload";
import { MAX_PDF_BYTES } from "@/lib/pdf-file";
import { RenewalStateProvider } from "@/components/renewal-state";

function renderUpload() {
  return render(<RenewalStateProvider><DocumentUpload /></RenewalStateProvider>);
}

const AGREEMENT_INPUT = "Upload tenancy agreement PDF";
const NOTICE_INPUT = "Upload rental renewal notice PDF";

function pdfFile(name: string, bytes = 2048) {
  return new File([new Uint8Array(bytes)], name, { type: "application/pdf" });
}

function pick(label: string, file: File) {
  fireEvent.change(screen.getByLabelText(label), { target: { files: [file] } });
}

function settleUploads() {
  act(() => {
    vi.advanceTimersByTime(1200);
  });
}

function continueButton() {
  return screen.getByRole("button", { name: /Continue to Assessment/i });
}

describe("Document Upload", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("keeps Continue to Assessment disabled until both valid PDFs are selected", () => {
    renderUpload();
    expect(continueButton()).toBeDisabled();

    pick(AGREEMENT_INPUT, pdfFile("tenancy-agreement.pdf"));
    settleUploads();
    expect(continueButton()).toBeDisabled();

    pick(NOTICE_INPUT, pdfFile("renewal-notice.pdf"));
    settleUploads();
    expect(continueButton()).toBeEnabled();
  });

  it("rejects a non-PDF file with an error and keeps Continue disabled", () => {
    renderUpload();

    pick(AGREEMENT_INPUT, new File(["png"], "contract-scan.png", { type: "image/png" }));
    settleUploads();

    expect(screen.getByRole("alert")).toHaveTextContent("Only PDF files are accepted");
    expect(continueButton()).toBeDisabled();
  });

  it("shows the selected filename and size, and Remove clears the card", () => {
    renderUpload();

    pick(AGREEMENT_INPUT, pdfFile("tenancy-agreement.pdf", 5000));
    settleUploads();

    expect(screen.getByText("tenancy-agreement.pdf")).toBeInTheDocument();
    expect(screen.getByText(/4\.9 KB/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Remove Tenancy Agreement/i }));
    expect(continueButton()).toBeDisabled();
    expect(screen.queryByText("tenancy-agreement.pdf")).not.toBeInTheDocument();
  });

  it("rejects a PDF over 10 MB with a size message and keeps Continue disabled", () => {
    renderUpload();

    pick(AGREEMENT_INPUT, pdfFile("huge-scan.pdf", MAX_PDF_BYTES + 1));
    settleUploads();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "File exceeds the 10 MB limit. Please upload a smaller PDF.",
    );
    expect(screen.queryByText("huge-scan.pdf")).not.toBeInTheDocument();
    expect(continueButton()).toBeDisabled();
  });

  it("accepts a PDF at exactly 10 MB and lets the tenant continue", () => {
    renderUpload();

    pick(AGREEMENT_INPUT, pdfFile("big-agreement.pdf", MAX_PDF_BYTES));
    settleUploads();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("big-agreement.pdf")).toBeInTheDocument();
    expect(continueButton()).toBeDisabled();

    pick(NOTICE_INPUT, pdfFile("renewal-notice.pdf"));
    settleUploads();
    expect(continueButton()).toBeEnabled();
  });

  it("lets the tenant select another file after an oversized PDF is rejected", () => {
    renderUpload();

    pick(AGREEMENT_INPUT, pdfFile("huge-scan.pdf", MAX_PDF_BYTES + 1));
    settleUploads();
    expect(continueButton()).toBeDisabled();

    pick(AGREEMENT_INPUT, pdfFile("tenancy-agreement.pdf"));
    settleUploads();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("tenancy-agreement.pdf")).toBeInTheDocument();
    expect(continueButton()).toBeDisabled();
  });
});
