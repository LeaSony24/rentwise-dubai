import { describe, expect, it } from "vitest";
import {
  SAMPLE_ASSESSMENT as S,
  canCompareOptions,
  deadlineStatus,
  housingOptions,
  monthlyBudget,
  rentChange,
  stressScenarios,
} from "@/lib/assessment";

const noExp = { utilities: null, internet: null, commute: null, school: null, otherEssentials: null };

describe("assessment", () => {
  it("computes annual difference and percentage increase", () => {
    expect(rentChange(100000, 110000)).toEqual({ difference: 10000, percent: 10 });
  });
  it("remaining income = income − monthly rent − expenses", () => {
    const b = monthlyBudget(30000, 120000, { ...noExp, utilities: 1000 });
    expect(b.remaining).toBe(19000);
    expect(b.rentShare).toBeCloseTo(33.33, 1);
    expect(b.essentialShare).toBeCloseTo(36.67, 1);
    expect(monthlyBudget(0, 120000, noExp).essentialShare).toBe(Infinity);
  });
  it("stress test applies +10% rent, −10% income and both", () => {
    const [base, rent, income, both] = stressScenarios(10000, 60000, noExp).map((s) => s);
    if (!base || !rent || !income || !both) throw new Error("expected four scenarios");
    expect(base.budget.remaining).toBe(5000);
    expect(rent.budget.remaining).toBeCloseTo(4500);
    expect(income.budget.remaining).toBeCloseTo(4000);
    expect(both.budget.remaining).toBeCloseTo(3500);
  });
  it("does not allow comparing options when data is missing", () => {
    const o = housingOptions(S);
    expect(o.negotiate.firstYear).toBeNull();
    expect(o.move.missing).toEqual(["Alternative property rent", "Moving costs"]);
    expect(canCompareOptions(o)).toBe(false);
    const full = housingOptions({ ...S, negotiationTargetAnnualRent: 105000, alternativeAnnualRent: 95000, movingCosts: 8000 });
    expect(full.move.firstYear).toBe(103000);
    expect(canCompareOptions(full)).toBe(true);
  });
  it("counts days to the tenant deadline", () => {
    const today = new Date("2027-02-18T10:00:00Z");
    expect(deadlineStatus("2027-02-28", today)).toEqual({ days: 10, status: "urgent" });
    expect(deadlineStatus("2027-02-10", today).status).toBe("passed");
    expect(deadlineStatus(null, today).status).toBe("not-set");
  });
});
