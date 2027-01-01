import { z } from "zod";

import { pdfFileError } from "@/lib/pdf-file";
import { CONFIRMED_AMOUNT_FIELDS, CONFIRMED_TEXT_FIELDS, parseRenewalBackendResponse } from "@/lib/renewal-api";

const TIMEOUT_MS = 90_000;
const amountField = z.string().trim().max(40).refine(
  (value) => value === "" || /^\d+(\.\d{1,2})?$/.test(value),
  "Enter a non-negative amount with at most two decimal places.",
);
const optionalDate = z.string().trim().refine(
  (value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value),
  "Use a date in YYYY-MM-DD format.",
);
const confirmedText = z.string().trim().max(500);
const confirmedAmount = z.string().trim().max(40).refine(
  (value) => value === "" || /^\d+(\.\d+)?$/.test(value),
  "Enter a non-negative amount.",
);
const fieldsSchema = z.object({
  ...Object.fromEntries(CONFIRMED_TEXT_FIELDS.map((key) => [key, confirmedText])),
  ...Object.fromEntries(CONFIRMED_AMOUNT_FIELDS.map((key) => [key, confirmedAmount])),
  monthly_take_home_income: amountField,
  monthly_rent: amountField,
  utilities: amountField,
  internet: amountField,
  commute: amountField,
  school: amountField,
  other_essentials: amountField,
  deadline_date: optionalDate,
  assessment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

type Environment = { [key: string]: string | undefined };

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

/** Server-only proxy. The n8n URL and provider response details never reach browser code. */
export async function handleRenewalAssessmentRequest(
  request: Request,
  env: Environment = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  if (!sameOrigin(request)) return failure("This request must come from the RentWise site.", 403);
  const webhookUrl = env["N8N_RENEWAL_WEBHOOK_URL"];
  if (!webhookUrl) return failure("The assessment service is not configured yet. Please try again later.", 503);

  let incoming: FormData;
  try {
    incoming = await request.formData();
  } catch {
    return failure("Please submit both PDFs and the review fields as a form.", 400);
  }

  const agreement = incoming.get("tenancy_agreement");
  const notice = incoming.get("renewal_notice");
  if (!(agreement instanceof File) || !(notice instanceof File)) {
    return failure("Both the tenancy agreement and renewal notice PDFs are required.", 400);
  }
  const fileError = pdfFileError(agreement) ?? pdfFileError(notice);
  if (fileError) return failure(fileError, 400);

  const rawFields = Object.fromEntries(
    [
      "monthly_take_home_income",
      "monthly_rent",
      "utilities",
      "internet",
      "commute",
      "school",
      "other_essentials",
      "deadline_date",
      "assessment_date",
      ...CONFIRMED_TEXT_FIELDS,
      ...CONFIRMED_AMOUNT_FIELDS,
    ].map((key) => [key, incoming.get(key) ?? ""]),
  );
  const parsedFields = fieldsSchema.safeParse(rawFields);
  if (!parsedFields.success) return failure("Some financial or date fields are invalid. Please review them and try again.", 400);

  const outgoing = new FormData();
  outgoing.append("tenancy_agreement", agreement);
  outgoing.append("renewal_notice", notice);
  for (const [key, value] of Object.entries(parsedFields.data)) outgoing.append(key, value);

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
      console.error(`n8n renewal assessment failed with HTTP ${response.status}.`);
      return failure("The assessment service could not process your documents. Please try again.", 502);
    }
    let payload: unknown;
    try {
      payload = JSON.parse(body);
    } catch {
      return failure("The assessment service returned an invalid response. Please try again.", 502);
    }
    const result = parseRenewalBackendResponse(payload);
    // Return the documented wire contract so the browser applies the same strict parser.
    return Response.json({
      status: result.status,
      extraction_validation: {
        validation_passed: result.validationPassed,
        issues: result.validationIssues,
      },
      extracted_data: result.extractedValues,
      draft: result.draft,
      requires_tenant_approval: result.requiresTenantApproval,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (controller.signal.aborted) {
      return failure("The assessment service took too long to respond. Please try again.", 504);
    }
    console.error("n8n renewal assessment request failed.", error);
    return failure("We couldn't reach the assessment service. Please try again.", 502);
  } finally {
    clearTimeout(timeout);
  }
}
