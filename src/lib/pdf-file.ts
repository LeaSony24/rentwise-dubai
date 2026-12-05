export const PDF_ACCEPT = "application/pdf,.pdf";

export const PDF_REJECT_MESSAGE = "Only PDF files are accepted. Please choose a .pdf file.";

export function isPdfFile(file: File): boolean {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

export function isValidPdf(file: File | null): file is File {
  return file !== null && isPdfFile(file);
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${Math.round(bytes)} B`;

  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;

  return `${(kb / 1024).toFixed(1)} MB`;
}
