export const PDF_ACCEPT = "application/pdf,.pdf";

export const PDF_REJECT_MESSAGE = "Only PDF files are accepted. Please choose a .pdf file.";

/** Largest PDF accepted per upload card. */
export const MAX_PDF_BYTES = 10 * 1024 * 1024;
export const MAX_PDF_LABEL = "10 MB";

export const PDF_SIZE_REJECT_MESSAGE = `File exceeds the ${MAX_PDF_LABEL} limit. Please upload a smaller PDF.`;

export function isPdfFile(file: File): boolean {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

export function isWithinSizeLimit(file: File): boolean {
  return file.size <= MAX_PDF_BYTES;
}

/** Returns why the file must be rejected, or null when it is an acceptable PDF. */
export function pdfFileError(file: File): string | null {
  if (!isPdfFile(file)) return PDF_REJECT_MESSAGE;
  if (!isWithinSizeLimit(file)) return PDF_SIZE_REJECT_MESSAGE;
  return null;
}

export function isValidPdf(file: File | null): file is File {
  return file !== null && isPdfFile(file) && isWithinSizeLimit(file);
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${Math.round(bytes)} B`;

  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;

  return `${(kb / 1024).toFixed(1)} MB`;
}
