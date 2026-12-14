/** Rent renewal assessment calculations. null means the data is not available — never estimate it. */

export type Expenses = {
  utilities: number | null;
  internet: number | null;
  commute: number | null;
  school: number | null;
  otherEssentials: number | null;
};

export type AssessmentInput = {
  tenantName: string;
  propertyAddress: string;
  currency: string;
  currentAnnualRent: number;
  proposedAnnualRent: number;
  contractEndDate: string;
  monthlyIncome: number | null;
  expenses: Expenses;
  /** Verified market data only. null = unavailable. */
  marketAnnualRent: number | null;
  /** Rent the tenant would propose when negotiating. */
  negotiationTargetAnnualRent: number | null;
  /** Annual rent of an actual alternative property. */
  alternativeAnnualRent: number | null;
  movingCosts: number | null;
  /** Deadline the tenant entered (YYYY-MM-DD). */
  tenantDeadline: string | null;
};

export function rentChange(current: number, proposed: number) {
  const difference = proposed - current;
  const percent = current > 0 ? (difference / current) * 100 : null;
  return { difference, percent };
}

export function sumExpenses(e: Expenses) {
  return Object.values(e).reduce<number>((s, v) => s + (v ?? 0), 0);
}

export type Budget = { income: number; rent: number; expenses: number; remaining: number; rentShare: number; essentialShare: number };

export function monthlyBudget(monthlyIncome: number, annualRent: number, expenses: Expenses): Budget {
  const rent = annualRent / 12;
  const exp = sumExpenses(expenses);
  return {
    income: monthlyIncome,
    rent,
    expenses: exp,
    remaining: monthlyIncome - rent - exp,
    rentShare: monthlyIncome > 0 ? (rent / monthlyIncome) * 100 : Infinity,
    /** Rent plus listed essential expenses as a share of income. */
    essentialShare: monthlyIncome > 0 ? ((rent + exp) / monthlyIncome) * 100 : Infinity,
  };
}

/** Stress scenarios use the proposed rent as the baseline. */
export function stressScenarios(monthlyIncome: number, proposedAnnualRent: number, expenses: Expenses) {
  return [
    { name: "Current financial situation", budget: monthlyBudget(monthlyIncome, proposedAnnualRent, expenses) },
    { name: "Rent increases by 10%", budget: monthlyBudget(monthlyIncome, proposedAnnualRent * 1.1, expenses) },
    { name: "Income decreases by 10%", budget: monthlyBudget(monthlyIncome * 0.9, proposedAnnualRent, expenses) },
    {
      name: "Rent +10% and income −10%",
      budget: monthlyBudget(monthlyIncome * 0.9, proposedAnnualRent * 1.1, expenses),
    },
  ];
}

export type OptionCosts = { monthly: number | null; firstYear: number | null; moving: number | null; missing: string[] };

export function housingOptions(i: AssessmentInput): Record<"stay" | "negotiate" | "move", OptionCosts> {
  const stay: OptionCosts = {
    monthly: i.proposedAnnualRent / 12,
    firstYear: i.proposedAnnualRent,
    moving: 0,
    missing: [],
  };
  const t = i.negotiationTargetAnnualRent;
  const negotiate: OptionCosts = {
    monthly: t === null ? null : t / 12,
    firstYear: t,
    moving: 0,
    missing: t === null ? ["Negotiation target rent"] : [],
  };
  const a = i.alternativeAnnualRent;
  const m = i.movingCosts;
  const move: OptionCosts = {
    monthly: a === null ? null : a / 12,
    firstYear: a === null || m === null ? null : a + m,
    moving: m,
    missing: [...(a === null ? ["Alternative property rent"] : []), ...(m === null ? ["Moving costs"] : [])],
  };
  return { stay, negotiate, move };
}

/** No option is ever highlighted while any option lacks the data needed to compare it. */
export function canCompareOptions(options: Record<string, OptionCosts>) {
  return Object.values(options).every((o) => o.missing.length === 0);
}

export type DeadlineStatus = "not-set" | "passed" | "urgent" | "approaching" | "on-track";

export function deadlineStatus(deadline: string | null, today: Date): { days: number | null; status: DeadlineStatus } {
  if (!deadline) return { days: null, status: "not-set" };
  const d = new Date(`${deadline}T00:00:00Z`);
  const t = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const days = Math.round((d.getTime() - t) / 86_400_000);
  const status = days < 0 ? "passed" : days <= 14 ? "urgent" : days <= 45 ? "approaching" : "on-track";
  return { days, status };
}

/** SYNTHETIC sample data — not a real tenant, property or market figure. */
export const SAMPLE_ASSESSMENT: AssessmentInput = {
  tenantName: "Sample Tenant A",
  propertyAddress: "Unit 000, Example Tower, Sample District",
  currency: "AED",
  currentAnnualRent: 100000,
  proposedAnnualRent: 110000,
  contractEndDate: "2027-03-31",
  monthlyIncome: 30000,
  expenses: { utilities: 900, internet: 400, commute: 1200, school: 2500, otherEssentials: 3000 },
  marketAnnualRent: null,
  negotiationTargetAnnualRent: null,
  alternativeAnnualRent: null,
  movingCosts: null,
  tenantDeadline: "2027-02-28",
};
