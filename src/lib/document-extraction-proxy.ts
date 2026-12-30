
import { pdfFileError } from "@/lib/pdf-file";

const TIMEOUT_MS = 90_000;

type Environment = { [key: string]: string | undefined };

type DocumentKind = "agreement" | "notice";

function failure(message: string, status: number) {
  return Response.json({ error: { message } }, { status });
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function unwrapResponse(value: unknown): Record<string, unknown> | null {
  const unwrapped = Array.isArray(value) ? value[0] : value;
  if (!isRecord(unwrapped)) return null;

  if (isRecord(unwrapped["data"])) return unwrapped["data"];
  if (isRecord(unwrapped["result"])) return unwrapped["result"];

  return unwrapped;
}

function isExplicitlyValidated(value: unknown): boolean {
  const root = unwrapResponse(value);
  if (!root) return false;

  const documentValidation = isRecord(root["document_validation"])
    ? root["document_validation"]
    : null;

  const extractionValidation = isRecord(root["extraction_validation"])
    ? root["extraction_validation"]
    : null;

  return (
    documentValidation?.["validation_passed"] === true ||
    extractionValidation?.["validation_passed"] === true
  );
}

async function callExtractionWorkflow(
  file: File,
  webhookUrl: string,
  binaryField: "data" | "data0",
  kind: DocumentKind,
  fetchImpl: typeof fetch,
): Promise<
  | { ok: true; payload: unknown }
  | { ok: false; message: string; status: number }
> {
  const outgoing = new FormData();
  outgoing.append(binaryField, file, file.name);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetchImpl(webhookUrl, {
      method: "POST",
      body: outgoing,
      redirect: "manual",
      signal: controller.signal,
    });

    const body = await response.text();

    if (!response.ok) {
      console.error(
        `n8n ${kind} extraction failed with HTTP ${response.status}.`,
      );

      return {
        ok: false,
        message: `The ${kind === "agreement" ? "tenancy agreement" : "renewal notice"} could not be processed.`,
        status: 502,
      };
    }

    let payload: unknown;

    try {
      payload = JSON.parse(body);
    } catch {
      return {
        ok: false,
        message: `The ${kind === "agreement" ? "tenancy agreement" : "renewal notice"} service returned an unreadable response.`,
        status: 502,
      };
    }

    if (!isExplicitlyValidated(payload)) {
      return {
        ok: false,
        message: `The ${kind === "agreement" ? "tenancy agreement" : "renewal notice"} did not pass document validation. Please review the document and try again.`,
        status: 422,
      };
    }

    return { ok: true, payload };
  } catch (error) {
    if (controller.signal.aborted) {
      return {
        ok: false,
        message: `The ${kind === "agreement" ? "tenancy agreement" : "renewal notice"} extraction timed out. Please try again.`,
        status: 504,
      };
    }

    console.error(`n8n ${kind} extraction request failed.`, error);

    return {
      ok: false,
      message: `We couldn't reach the ${kind === "agreement" ? "tenancy agreement" : "renewal notice"} extraction service.`,
      status: 502,
    };
  } finally {
    clearTimeout(timeout);
  }
}

/** Server-only proxy for the two existing n8n document extraction workflows. */
export async function handleDocumentExtractionRequest(
  request: Request,
  env: Environment = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  if (!sameOrigin(request)) {
    return failure("This request must come from the RentWise site.", 403);
  }

  const agreementUrl = env["N8N_DOCUMENT_ANALYSIS_WEBHOOK_URL"];
  const noticeUrl = env["N8N_NOTICE_ANALYSIS_WEBHOOK_URL"];

  if (!agreementUrl || !noticeUrl) {
    return failure(
      "The document extraction service is not configured yet.",
      503,
    );
  }

  let incoming: FormData;

  try {
    incoming = await request.formData();
  } catch {
    return failure("Please submit both PDF documents as a form.", 400);
  }

  const agreement = incoming.get("tenancy_agreement");
  const notice = incoming.get("renewal_notice");

  if (!(agreement instanceof File) || !(notice instanceof File)) {
    return failure(
      "Both the tenancy agreement and renewal notice PDFs are required.",
      400,
    );
  }

  const fileError = pdfFileError(agreement) ?? pdfFileError(notice);

  if (fileError) {
    return failure(fileError, 400);
  }

  const [agreementResult, noticeResult] = await Promise.all([
    callExtractionWorkflow(
      agreement,
      agreementUrl,
      "data",
      "agreement",
      fetchImpl,
    ),
    callExtractionWorkflow(
      notice,
      noticeUrl,
      "data0",
      "notice",
      fetchImpl,
    ),
  ]);

  if (!agreementResult.ok) {
    return failure(agreementResult.message, agreementResult.status);
  }

  if (!noticeResult.ok) {
    return failure(noticeResult.message, noticeResult.status);
  }

  return Response.json(
    {
      agreement: agreementResult.payload,
      notice: noticeResult.payload,
      extraction_validation: {
        agreement_validated: true,
        notice_validated: true,
        validation_passed: true,
      },
    },
    {
      headers: { "Cache-Control": "no-store" },
    },
  );
}
