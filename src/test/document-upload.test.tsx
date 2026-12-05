import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DocumentUpload } from "@/components/upload/document-upload";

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
    render(<DocumentUpload />);
    expect(continueButton()).toBeDisabled();

    pick(AGREEMENT_INPUT, pdfFile("tenancy-agreement.pdf"));
    settleUploads();
    expect(continueButton()).toBeDisabled();

    pick(NOTICE_INPUT, pdfFile("renewal-notice.pdf"));
    settleUploads();
    expect(continueButton()).toBeEnabled();
  });

  it("rejects a non-PDF file with an error and keeps Continue disabled", () => {
    render(<DocumentUpload />);

    pick(AGREEMENT_INPUT, new File(["png"], "contract-scan.png", { type: "image/png" }));
    settleUploads();

    expect(screen.getByRole("alert")).toHaveTextContent("Only PDF files are accepted");
    expect(continueButton()).toBeDisabled();
  });

  it("shows the selected filename and size, and Remove clears the card", () => {
    render(<DocumentUpload />);

    pick(AGREEMENT_INPUT, pdfFile("tenancy-agreement.pdf", 5000));
    settleUploads();

    expect(screen.getByText("tenancy-agreement.pdf")).toBeInTheDocument();
    expect(screen.getByText(/4\.9 KB/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Remove Tenancy Agreement/i }));
    expect(continueButton()).toBeDisabled();
    expect(screen.queryByText("tenancy-agreement.pdf")).not.toBeInTheDocument();
  });
});
