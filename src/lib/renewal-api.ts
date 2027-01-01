
import type { ReviewValues } from "@/lib/review-fields";
import { amount, type FinancialValues } from "@/lib/review-assessment";

export type RenewalBackendResult = {
  validationPassed: boolean | null;
  validationIssues: string[];
  extractedValues: ReviewValues | null;
  status: string | null;
  draft: string | null;
  requiresTenantApproval: boolean;
};

export type RenewalSubmission = {
  agreement: File;
  notice: File;
  values: ReviewValues;
  financial: FinancialValues;
  assessmentDate?: string;
};

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function rootRecord(input: unknown): Record<string, unknown> | null {
  const unwrapped = Array.isArray(input) ? input[0] : input;
  const root = record(unwrapped);
  if (!root) return null;
  if (root["extraction_validation"] || root["extractionValidation"]) return root;
  return record(root["data"]) ?? record(root["result"]) ?? root;
}

function text(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

function firstText(
  sources: (Record<string, unknown> | null)[],
  keys: string[],
): string | null {
  for (const source of sources) {
    if (!source) continue;
    for (const key of keys) {
      const value = text(source[key]);
      if (value !== null) return value;
    }
  }
  return null;
}

function extractionValues(
  source: Record<string, unknown> | null,
): ReviewValues | null {
  if (!source) return null;

  const agreement =
    record(source["tenancy_agreement"]) ?? record(source["agreement"]);
  const notice =
    record(source["renewal_notice"]) ?? record(source["notice"]);
  const sources = [source];

  const values: ReviewValues = {
    tenantNameAgreement: firstText(
      [source, agreement],
      [
        "tenantNameAgreement",
        "tenant_name_agreement",
        "agreement_tenant_name",
        "agreementTenantName",
        "tenant_name",
        "tenantName",
      ],
    ),
    tenantNameNotice: firstText(
      [source, notice],
      [
        "tenantNameNotice",
        "tenant_name_notice",
        "notice_tenant_name",
        "noticeTenantName",
        "tenant_name",
        "tenantName",
      ],
    ),
    landlordName: firstText([source, agreement], [
      "landlordName",
      "landlord_name",
    ]),
    propertyAddressAgreement: firstText(
      [source, agreement],
      [
        "propertyAddressAgreement",
        "property_address_agreement",
        "agreement_property_address",
        "agreementPropertyAddress",
        "property_address",
        "propertyAddress",
      ],
    ),
    propertyAddressNotice: firstText(
      [source, notice],
      [
        "propertyAddressNotice",
        "property_address_notice",
        "notice_property_address",
        "noticePropertyAddress",
        "property_address",
        "propertyAddress",
      ],
    ),
    propertyType: firstText([source, agreement], [
      "propertyType",
      "property_type",
    ]),
    contractStartDate: firstText([source, agreement], [
      "contractStartDate",
      "contract_start_date",
      "start_date",
    ]),
    contractEndDate: firstText([source, agreement], [
      "contractEndDate",
      "contract_end_date",
      "end_date",
    ]),
    currentAnnualRent: firstText([...sources, agreement], [
      "currentAnnualRent",
      "current_annual_rent",
      "annual_rent",
    ]),
    securityDeposit: firstText([source, agreement], [
      "securityDeposit",
      "security_deposit",
    ]),
    currency: firstText([source, agreement, notice], ["currency"]),
    proposedAnnualRent: firstText([source, notice], [
      "proposedAnnualRent",
      "proposed_annual_rent",
      "new_annual_rent",
      "proposed_rent",
    ]),
    noticeReceivedDate: firstText([source, notice], [
      "noticeReceivedDate",
      "notice_received_date",
      "date_received",
    ]),
  };

  return Object.values(values).some((value) => value !== null)
    ? values
    : null;
}

function issueText(value: unknown): string[] {
  if (typeof value === "string") {
    return value.trim() ? [value.trim().slice(0, 500)] : [];
  }

  if (Array.isArray(value)) {
    return value.flatMap(issueText).slice(0, 20);
  }

  const item = record(value);
  if (!item) return [];

  const message = firstText(
    [item],
    ["message", "issue", "reason", "description", "error"],
  );

  if (message) return [message.slice(0, 500)];

  return Object.values(item).flatMap(issueText).slice(0, 20);
}

/** Normalize only the documented n8n contract; unknown responses never count as validated. */
export function parseRenewalBackendResponse(
  input: unknown,
): RenewalBackendResult {
  const root = rootRecord(input);
  const validation = record(root?.["extraction_validation"]);
  const rawPassed = validation?.["validation_passed"];
  const validationPassed =
    typeof rawPassed === "boolean" ? rawPassed : null;

  const extraction = record(
    root?.["extracted_information"] ??
      root?.["extracted_data"] ??
      root?.["extraction"] ??
      root?.["extracted"] ??
      root?.["review_values"] ??
      root?.["extractedValues"],
  );

  const checks = record(validation?.["checks"]);

  const checkIssues = [
    ...(checks?.["tenant_names_match"] === false
      ? ["Validation check failed: the tenant names do not match."]
      : []),
    ...(checks?.["property_addresses_match"] === false
      ? ["Validation check failed: the property addresses do not match."]
      : []),
  ];

  const requiresTenantApproval =
    root?.["requires_tenant_approval"] === true;

  const draft =
    root?.["status"] === "draft_ready" &&
    validationPassed === true &&
    requiresTenantApproval
      ? text(root?.["draft"])
      : null;

  return {
    validationPassed,
    validationIssues: [
      ...issueText(
        validation?.["issues"] ??
          validation?.["validation_issues"] ??
          validation?.["errors"] ??
          root?.["validation_issues"] ??
          root?.["validationIssues"],
      ),
      ...checkIssues,
    ],
    extractedValues: extractionValues(extraction),
    status: text(root?.["status"]),
    draft,
    requiresTenantApproval,
  };
}

/** Shared gate for storage, display and tenant approval, not just response parsing. */
export function isAcceptableDraft(
  result: RenewalBackendResult | null,
): boolean {
  return (
    result?.status === "draft_ready" &&
    result.validationPassed === true &&
    result.requiresTenantApproval === true &&
    Boolean(result.draft?.trim())
  );
}

/** Confirmed review-page details sent to n8n; they take precedence over the workflow's own extraction. */
export const CONFIRMED_TEXT_FIELDS = [
  "confirmed_tenant_name",
  "confirmed_landlord_name",
  "confirmed_property_address",
  "confirmed_property_type",
  "confirmed_contract_start_date",
  "confirmed_contract_end_date",
  "confirmed_currency",
  "confirmed_notice_received_date",
] as const;
export const CONFIRMED_AMOUNT_FIELDS = [
  "confirmed_current_annual_rent",
  "confirmed_proposed_annual_rent",
  "confirmed_security_deposit",
  "negotiation_target_annual_rent",
] as const;

/** Blank or unreadable amounts stay blank: nothing is estimated. */
function amountText(value: string | null): string {
  const parsed = amount(value);
  return parsed === null ? "" : String(parsed);
}

export function buildRenewalFormData(
  submission: RenewalSubmission,
): FormData {
  const form = new FormData();

  form.append("tenancy_agreement", submission.agreement);
  form.append("renewal_notice", submission.notice);

  const proposedAnnualRent = amount(submission.values.proposedAnnualRent);

  form.append(
    "monthly_take_home_income",
    submission.financial.monthlyTakeHomeIncome.trim(),
  );
  form.append(
    "monthly_rent",
    proposedAnnualRent === null
      ? ""
      : (proposedAnnualRent / 12).toFixed(2),
  );
  form.append("utilities", submission.financial.utilities.trim());
  form.append("internet", submission.financial.internet.trim());
  form.append("commute", submission.financial.commute.trim());
  form.append("school", submission.financial.school.trim());
  form.append("other_essentials", submission.financial.otherEssentials.trim());
  form.append("deadline_date", submission.financial.deadlineDate.trim());
  form.append(
    "assessment_date",
    submission.assessmentDate ?? new Date().toISOString().slice(0, 10),
  );

  const v = submission.values;
  const confirmed: Record<(typeof CONFIRMED_TEXT_FIELDS)[number] | (typeof CONFIRMED_AMOUNT_FIELDS)[number], string> = {
    confirmed_tenant_name: v.tenantNameAgreement?.trim() ?? "",
    confirmed_landlord_name: v.landlordName?.trim() ?? "",
    confirmed_property_address: v.propertyAddressAgreement?.trim() ?? "",
    confirmed_property_type: v.propertyType?.trim() ?? "",
    confirmed_contract_start_date: v.contractStartDate?.trim() ?? "",
    confirmed_contract_end_date: v.contractEndDate?.trim() ?? "",
    confirmed_currency: v.currency?.trim() ?? "",
    confirmed_notice_received_date: v.noticeReceivedDate?.trim() ?? "",
    confirmed_current_annual_rent: amountText(v.currentAnnualRent),
    confirmed_proposed_annual_rent: amountText(v.proposedAnnualRent),
    confirmed_security_deposit: amountText(v.securityDeposit),
    negotiation_target_annual_rent: amountText(submission.financial.negotiationTargetAnnualRent),
  };
  for (const [key, value] of Object.entries(confirmed)) form.append(key, value);

  return form;
}

function responseError(payload: unknown): string | null {
  const root = record(payload);
  const error = record(root?.["error"]);

  return (
    text(error?.["message"]) ??
    text(root?.["error"]) ??
    text(root?.["message"])
  );
}

export async function submitRenewalAssessment(
  submission: RenewalSubmission,
  fetchImpl: typeof fetch = fetch,
): Promise<RenewalBackendResult> {
  let response: Response;

  try {
    response = await fetchImpl("/api/renewal-assessment", {
      method: "POST",
      body: buildRenewalFormData(submission),
    });
  } catch {
    throw new Error(
      "We couldn't reach the assessment service. Check your connection and try again.",
    );
  }

  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    throw new Error(
      "The assessment service returned an unreadable response. Please try again.",
    );
  }

  if (!response.ok) {
    throw new Error(
      responseError(payload) ??
        "The assessment could not be completed. Please try again.",
    );
  }

  return parseRenewalBackendResponse(payload);
}

/* -------------------------------------------------------------------------- */
/* Document extraction                                                        */
/* -------------------------------------------------------------------------- */

type DocumentExtractionResponse = {
  agreement: unknown;
  notice: unknown;
  extraction_validation: {
    agreement_validated: boolean;
    notice_validated: boolean;
    validation_passed: boolean;
  };
};

function extractionRecord(
  value: unknown,
): Record<string, unknown> | null {
  if (Array.isArray(value)) {
    return extractionRecord(value[0]);
  }

  const root = record(value);
  if (!root) return null;

  if (root["data"] !== undefined) {
    return extractionRecord(root["data"]);
  }

  if (root["result"] !== undefined) {
    return extractionRecord(root["result"]);
  }

  return root;
}

function extractionText(value: unknown): string | null {
  return text(value);
}

function validatedDocument(value: unknown): Record<string, unknown> {
  const root = extractionRecord(value);

  if (!root) {
    throw new Error(
      "An extraction workflow returned an invalid response.",
    );
  }

  const validation =
    record(root["document_validation"]) ??
    record(root["extraction_validation"]);

  if (validation?.["validation_passed"] !== true) {
    throw new Error(
      "A document did not pass validation. Please review your PDFs.",
    );
  }

  const extracted =
    record(root["extracted_document"]) ??
    record(root["extracted_data"]) ??
    root;

  return { ...root, ...extracted };
}

/** Extracts both uploaded PDFs before the user reaches the review page. */
export async function extractRenewalDocuments(
  agreement: File,
  notice: File,
  fetchImpl: typeof fetch = fetch,
): Promise<ReviewValues> {
  const formData = new FormData();

  formData.append("tenancy_agreement", agreement);
  formData.append("renewal_notice", notice);

  let response: Response;

  try {
    response = await fetchImpl("/api/document-extraction", {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new Error(
      "We couldn't reach the document extraction service. Check your connection and try again.",
    );
  }

  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    throw new Error(
      "The document extraction service returned an unreadable response.",
    );
  }

  if (!response.ok) {
    throw new Error(
      responseError(payload) ??
        "We couldn't extract your documents. Please try again.",
    );
  }

  const responseData = record(payload) as
    | DocumentExtractionResponse
    | null;

  if (!responseData) {
    throw new Error(
      "The document extraction service returned an invalid response.",
    );
  }

  const combinedValidation = record(
    responseData.extraction_validation,
  );

  if (
    combinedValidation?.["validation_passed"] !== true ||
    combinedValidation?.["agreement_validated"] !== true ||
    combinedValidation?.["notice_validated"] !== true
  ) {
    throw new Error(
      "Both documents must pass validation before review.",
    );
  }

  const agreementData = validatedDocument(responseData.agreement);
  const noticeData = validatedDocument(responseData.notice);

  return {
    tenantNameAgreement: extractionText(agreementData["tenant_name"]),
    tenantNameNotice: extractionText(noticeData["tenant_name"]),
    landlordName: extractionText(agreementData["landlord_name"]),
    propertyAddressAgreement: extractionText(
      agreementData["property_address"],
    ),
    propertyAddressNotice: extractionText(
      noticeData["property_address"],
    ),
    propertyType: extractionText(agreementData["property_type"]),
    contractStartDate: extractionText(
      agreementData["contract_start_date"],
    ),
    contractEndDate: extractionText(
      agreementData["contract_end_date"],
    ),
    currentAnnualRent: extractionText(
      agreementData["current_annual_rent"] ??
        agreementData["annual_rent"],
    ),
    securityDeposit: extractionText(
      agreementData["security_deposit"],
    ),
    currency: extractionText(
      agreementData["currency"] ?? noticeData["currency"],
    ),
    proposedAnnualRent: extractionText(
      noticeData["proposed_rent"] ??
        noticeData["proposed_annual_rent"],
    ),
    noticeReceivedDate: extractionText(
      noticeData["notice_received_date"],
    ),
  };
}
