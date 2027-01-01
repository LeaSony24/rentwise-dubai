import type { AssessmentInput } from "@/lib/assessment";
import type { ReviewValues } from "@/lib/review-fields";

export type FinancialValues = {
  monthlyTakeHomeIncome: string;
  utilities: string;
  internet: string;
  commute: string;
  school: string;
  otherEssentials: string;
  deadlineDate: string;
  /** Optional rent the tenant wants to propose. Blank = not supplied; never invented. */
  negotiationTargetAnnualRent: string;
};

export const EMPTY_FINANCIAL_VALUES: FinancialValues = {
  monthlyTakeHomeIncome: "",
  utilities: "",
  internet: "",
  commute: "",
  school: "",
  otherEssentials: "",
  deadlineDate: "",
  negotiationTargetAnnualRent: "",
};

export type ReviewAssessment = Omit<AssessmentInput, "currentAnnualRent" | "proposedAnnualRent" | "contractEndDate"> & {
  currentAnnualRent: number | null;
  proposedAnnualRent: number | null;
  contractEndDate: string | null;
};

export function amount(value: string | null): number | null {
  if (!value?.trim()) return null;
  const parsed = Number(value.trim().replace(/,/g, ""));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

/** Only confirmed document and financial values; unavailable financial/market inputs remain null. */
export function reviewAssessment(
  values: ReviewValues | null,
  financial: FinancialValues | null = null,
): ReviewAssessment {
  return {
    tenantName: values?.tenantNameAgreement?.trim() || "Not available",
    propertyAddress: values?.propertyAddressAgreement?.trim() || "Not available",
    currency: values?.currency?.trim() || "",
    currentAnnualRent: amount(values?.currentAnnualRent ?? null),
    proposedAnnualRent: amount(values?.proposedAnnualRent ?? null),
    contractEndDate: values?.contractEndDate || null,
    monthlyIncome: amount(financial?.monthlyTakeHomeIncome ?? null),
    expenses: {
      utilities: amount(financial?.utilities ?? null),
      internet: amount(financial?.internet ?? null),
      commute: amount(financial?.commute ?? null),
      school: amount(financial?.school ?? null),
      otherEssentials: amount(financial?.otherEssentials ?? null),
    },
    marketAnnualRent: null,
    negotiationTargetAnnualRent: amount(financial?.negotiationTargetAnnualRent ?? null),
    alternativeAnnualRent: null,
    movingCosts: null, tenantDeadline: financial?.deadlineDate || null,
  };
}
