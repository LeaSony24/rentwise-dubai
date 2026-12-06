import type { AssessmentInput } from "@/lib/assessment";
import type { ReviewValues } from "@/lib/review-fields";

export type ReviewAssessment = Omit<AssessmentInput, "currentAnnualRent" | "proposedAnnualRent" | "contractEndDate"> & {
  currentAnnualRent: number | null;
  proposedAnnualRent: number | null;
  contractEndDate: string | null;
};

function amount(value: string | null): number | null {
  if (!value?.trim()) return null;
  const parsed = Number(value.trim().replace(/,/g, ""));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

/** Only confirmed document values; unavailable financial/market inputs remain null. */
export function reviewAssessment(values: ReviewValues | null): ReviewAssessment {
  return {
    tenantName: values?.tenantNameAgreement?.trim() || "Not available",
    propertyAddress: values?.propertyAddressAgreement?.trim() || "Not available",
    currency: values?.currency?.trim() || "",
    currentAnnualRent: amount(values?.currentAnnualRent ?? null),
    proposedAnnualRent: amount(values?.proposedAnnualRent ?? null),
    contractEndDate: values?.contractEndDate || null,
    monthlyIncome: null,
    expenses: { utilities: null, internet: null, commute: null, school: null, otherEssentials: null },
    marketAnnualRent: null, negotiationTargetAnnualRent: null, alternativeAnnualRent: null,
    movingCosts: null, tenantDeadline: null,
  };
}