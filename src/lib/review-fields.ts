/** Review of extracted document data. A field's value is null when it was not found in the document. */
export type ReviewValues = {
  tenantNameAgreement: string | null;
  tenantNameNotice: string | null;
  landlordName: string | null;
  propertyAddressAgreement: string | null;
  propertyAddressNotice: string | null;
  propertyType: string | null;
  contractStartDate: string | null;
  contractEndDate: string | null;
  currentAnnualRent: string | null;
  securityDeposit: string | null;
  currency: string | null;
  proposedAnnualRent: string | null;
  noticeReceivedDate: string | null;
};

export type ReviewField = keyof ReviewValues;

/** Fields the assessment cannot be prepared without. Property type is optional ("if available"). */
export const IMPORTANT_FIELDS: ReviewField[] = [
  "tenantNameAgreement",
  "landlordName",
  "propertyAddressAgreement",
  "contractStartDate",
  "contractEndDate",
  "currentAnnualRent",
  "currency",
  "proposedAnnualRent",
];

export function isBlank(value: string | null) {
  return value === null || value.trim() === "";
}

export function missingImportantFields(values: ReviewValues): ReviewField[] {
  return IMPORTANT_FIELDS.filter((f) => isBlank(values[f]));
}

function normalise(value: string) {
  return value.trim().toLowerCase().replace(/[\s,.]+/g, " ");
}

/** A mismatch only counts when both documents show a value; differences are never auto-resolved. */
function differs(a: string | null, b: string | null) {
  if (isBlank(a) || isBlank(b)) return false;
  return normalise(a as string) !== normalise(b as string);
}

export function documentMismatches(values: ReviewValues) {
  return {
    tenantName: differs(values.tenantNameAgreement, values.tenantNameNotice),
    propertyAddress: differs(values.propertyAddressAgreement, values.propertyAddressNotice),
  };
}

/** SYNTHETIC placeholder data — not a real tenant. Replaced once document extraction is connected. */
export const SYNTHETIC_EXTRACTION: ReviewValues = {
  tenantNameAgreement: "Sample Tenant A",
  tenantNameNotice: "Sample Tenant A",
  landlordName: "Sample Landlord LLC",
  propertyAddressAgreement: "Unit 000, Example Tower, Sample District",
  propertyAddressNotice: "Unit 001, Example Tower, Sample District",
  propertyType: null,
  contractStartDate: "2025-01-01",
  contractEndDate: "2025-12-31",
  currentAnnualRent: "100000",
  securityDeposit: "5000",
  currency: "AED",
  proposedAnnualRent: "110000",
  noticeReceivedDate: null,
};
