import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { isAcceptableDraft } from "@/lib/renewal-api";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  FlaskConical,
  Home,
  Info,
  MessageSquareText,
  Scale,
  ShieldAlert,
  TrendingUp,
  Truck,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import {
  SAMPLE_ASSESSMENT,
  canCompareOptions,
  deadlineStatus,
  housingOptions,
  monthlyBudget,
  rentChange,
  stressScenarios,
  type DeadlineStatus,
  type OptionCosts,
} from "@/lib/assessment";
import { cn } from "@/lib/utils";
import { useRenewalState } from "@/components/renewal-state";
import { reviewAssessment } from "@/lib/review-assessment";

const formatAmount = (n: number | null, currency: string) =>
  n === null || !currency ? "Not available" : `${currency} ${Math.round(n).toLocaleString("en-US")}`;
const fmtDate = (d: string | null) =>
  !d || !Number.isFinite(new Date(`${d}T00:00:00Z`).getTime()) ? "Not available" : new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function Card({ title, icon: Icon, children, className }: { title: string; icon: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-3xl border border-border bg-card p-6 shadow-card", className)}>
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-teal-soft text-primary">
          <Icon className="size-5" />
        </span>
        <h2 className="font-display text-xl font-semibold">{title}</h2>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Row({ label, value, strong, muted }: { label: string; value: ReactNode; strong?: boolean; muted?: boolean }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 border-b border-border/70 py-2.5 text-sm last:border-0">
      <span className="min-w-0 text-muted-foreground">{label}</span>
      <span className={cn("text-right", strong && "font-semibold", muted && "text-muted-foreground italic")}>{value}</span>
    </div>
  );
}

function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "warn" | "danger" | "ok" }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium",
        tone === "neutral" && "bg-secondary text-muted-foreground",
        tone === "ok" && "bg-teal-soft text-accent",
        tone === "warn" && "bg-amber-100 text-amber-800",
        tone === "danger" && "bg-destructive/10 text-destructive",
      )}
    >
      {children}
    </span>
  );
}

const STATUS: Record<DeadlineStatus, { label: string; tone: "neutral" | "warn" | "danger" | "ok" }> = {
  "not-set": { label: "No deadline entered", tone: "neutral" },
  passed: { label: "Deadline passed", tone: "danger" },
  urgent: { label: "Urgent", tone: "danger" },
  approaching: { label: "Approaching", tone: "warn" },
  "on-track": { label: "On track", tone: "ok" },
};

export function AssessmentDashboard({ demo = false }: { demo?: boolean }) {
  const { confirmedValues, confirmedFinancialValues, backendResult, draftText, draftApproved, setDraftText, setDraftApproved } = useRenewalState();
  const isDemo = demo && import.meta.env.DEV;
  const A = isDemo ? SAMPLE_ASSESSMENT : reviewAssessment(confirmedValues, confirmedFinancialValues);
  const fmt = (n: number | null) => formatAmount(n, A.currency);
  const change = A.currentAnnualRent === null || A.proposedAnnualRent === null ? null : rentChange(A.currentAnnualRent, A.proposedAnnualRent);
  const budget = A.monthlyIncome === null || A.proposedAnnualRent === null ? null : monthlyBudget(A.monthlyIncome, A.proposedAnnualRent, A.expenses);
  const scenarios = A.monthlyIncome === null || A.proposedAnnualRent === null ? [] : stressScenarios(A.monthlyIncome, A.proposedAnnualRent, A.expenses);
  const options = A.currentAnnualRent === null || A.proposedAnnualRent === null || A.contractEndDate === null
    ? {
        stay: { monthly: A.proposedAnnualRent === null ? null : A.proposedAnnualRent / 12, firstYear: A.proposedAnnualRent, moving: 0, missing: A.proposedAnnualRent === null ? ["Proposed annual rent"] : [] },
        negotiate: { monthly: null, firstYear: null, moving: 0, missing: ["Negotiation target rent"] },
        move: { monthly: null, firstYear: null, moving: null, missing: ["Alternative property rent", "Moving costs"] },
      }
    : housingOptions({ ...A, currentAnnualRent: A.currentAnnualRent, proposedAnnualRent: A.proposedAnnualRent, contractEndDate: A.contractEndDate });
  const comparable = canCompareOptions(options);

  // Computed after mount so the server and browser agree on "today".
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => setToday(new Date()), []);
  const deadline = today ? deadlineStatus(A.tenantDeadline, today) : null;

  const expenseRows: [string, number | null][] = [
    ["Utilities", A.expenses.utilities],
    ["Internet", A.expenses.internet],
    ["Commute", A.expenses.commute],
    ["School expenses", A.expenses.school],
    ["Other essential expenses", A.expenses.otherEssentials],
  ];

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-14 md:py-20">
      <h1 className="max-w-3xl font-display text-4xl font-semibold leading-[1.08] tracking-tight md:text-5xl">
        Your Rent Renewal Assessment
      </h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
        A clear view of your renewal, your budget and your options. Everything here is for your
        review — nothing is decided or sent on your behalf.
      </p>

      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-dashed border-primary/50 bg-teal-soft px-5 py-4 text-sm">
        <FlaskConical className="mt-0.5 size-5 shrink-0 text-primary" />
        <p className="text-accent">
          {isDemo ? <><span className="font-medium">Development demo data only.</span> All figures are synthetic placeholders — not a real tenant, property, income or market figure.</> : confirmedValues ? "Based on your confirmed document details. Financial and market information not provided is unavailable." : "No confirmed information is available. Review and confirm your document details first."}
        </p>
      </div>

      {/* 1. Overview */}
      <section className="mt-8 rounded-3xl bg-accent p-6 text-accent-foreground shadow-lift md:p-8">
        <p className="text-xs font-medium uppercase tracking-wider text-primary">Assessment Overview</p>
        <h2 className="mt-2 font-display text-2xl font-semibold">{A.tenantName}</h2>
        <p className="mt-1 text-sm opacity-80">{A.propertyAddress}</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            ["Current annual rent", fmt(A.currentAnnualRent)],
            ["Proposed annual rent", fmt(A.proposedAnnualRent)],
            ["Contract end date", fmtDate(A.contractEndDate)],
          ].map(([l, v]) => (
            <div key={l} className="rounded-2xl bg-accent-foreground/10 px-4 py-3">
              <p className="text-xs opacity-75">{l}</p>
              <p className="mt-1 font-display text-xl font-semibold">{v}</p>
            </div>
          ))}
        </div>
      </section>

      {backendResult && isAcceptableDraft(backendResult) && (
        <Card title="AI Negotiation Draft" icon={MessageSquareText} className="mt-6">
          <div className={cn(
            "flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm",
            draftApproved ? "border-primary/40 bg-teal-soft" : "border-amber-400/60 bg-amber-50",
          )}>
            <AlertTriangle className={cn("mt-0.5 size-4 shrink-0", draftApproved ? "text-primary" : "text-amber-600")} />
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">{draftApproved ? "Approved by the tenant." : "Unapproved draft — tenant approval required."}</span>{" "}
              This draft has not been sent or shared.
            </p>
          </div>
          <div className="mt-4 rounded-2xl border border-border bg-background p-5">
            <label htmlFor="draft-text" className="text-xs font-medium text-muted-foreground">Review and edit your draft (editing clears approval)</label>
            <textarea
              id="draft-text"
              value={draftText ?? backendResult.draft ?? ""}
              onChange={(event) => setDraftText(event.target.value)}
              rows={12}
              className="mt-2 w-full resize-y bg-transparent text-sm leading-relaxed text-foreground outline-hidden"
            />
            {draftText !== null && draftText !== backendResult.draft && (
              <button type="button" onClick={() => setDraftText(null)} className="mt-3 text-xs font-medium text-primary underline-offset-4 hover:underline">
                Restore original draft (clears approval)
              </button>
            )}
          </div>
          <label className="mt-4 flex items-start gap-3 rounded-2xl border border-border bg-secondary px-5 py-4 text-sm">
            <input
              type="checkbox"
              checked={draftApproved}
              disabled={!(draftText ?? backendResult.draft ?? "").trim()}
              onChange={(event) => setDraftApproved(event.target.checked)}
              className="mt-0.5 size-4 accent-[var(--primary)]"
            />
            <span>I approve this negotiation draft for any future sending or sharing action.</span>
          </label>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Approval only records your choice in this session. RentWise has no sending or sharing action connected, and nothing is sent automatically.
          </p>
        </Card>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* 2. Rent assessment */}
        <Card title="Rent Assessment" icon={TrendingUp}>
          <Row label="Current annual rent" value={fmt(A.currentAnnualRent)} />
          <Row label="Proposed annual rent" value={fmt(A.proposedAnnualRent)} />
          <Row label="Annual difference" value={change && A.currency ? `${change.difference >= 0 ? "+" : "−"}${fmt(Math.abs(change.difference))}` : "Not available"} strong />
          <Row label="Monthly difference" value={change && A.currency ? `${change.difference >= 0 ? "+" : "−"}${fmt(Math.abs(change.difference) / 12)}` : "Not available"} />
          <Row label="Percentage increase" value={change?.percent == null ? "Not available" : `${change.percent.toFixed(1)}%`} strong />
          <Row
            label="Market rent status"
            value={A.marketAnnualRent === null ? <Pill tone="warn">Verified market data unavailable</Pill> : fmt(A.marketAnnualRent)}
          />
          <Row label="Legal compliance" value={<Pill>Not determined</Pill>} />
          {change && change.percent !== null && A.currency && (
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Your landlord proposes {fmt(A.proposedAnnualRent)} a year instead of {fmt(A.currentAnnualRent)} — a change of {change.percent.toFixed(1)}%, or about {fmt(Math.abs(change.difference) / 12)} {change.difference >= 0 ? "more" : "less"} each month. These figures come from your confirmed document details.
            </p>
          )}
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            We don&apos;t state a permitted increase or whether this renewal is compliant without
            verified information.
          </p>
        </Card>

        {/* 3. Affordability */}
        <Card title="Affordability Assessment" icon={Wallet}>
          {budget ? (
            <>
              <Row label="Monthly take-home income" value={fmt(budget.income)} />
              <Row label="Monthly rent (proposed)" value={fmt(budget.rent)} />
              {expenseRows.map(([l, v]) => (
                <Row key={l} label={l} value={v === null ? "Not provided" : fmt(v)} muted={v === null} />
              ))}
              <Row label="Remaining monthly income" value={fmt(budget.remaining)} strong />
              <div className="mt-4 rounded-2xl bg-secondary p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Rent as share of income</span>
                  <span className="font-semibold">{budget.rentShare.toFixed(1)}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-border">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, budget.rentShare)}%` }} />
                </div>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Rent + listed essentials as share of income</span>
                  <span className="font-semibold">{Number.isFinite(budget.essentialShare) ? `${budget.essentialShare.toFixed(1)}%` : "Not available"}</span>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {budget.remaining < 0
                    ? `Your listed costs are ${fmt(Math.abs(budget.remaining))} more than your monthly income at the proposed rent.`
                    : `After the proposed rent and listed essentials, about ${fmt(budget.remaining)} remains each month.`}{" "}
                  Expenses you didn&apos;t provide are not included.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Pill tone={budget.rentShare > 30 ? "warn" : "ok"}>
                    {budget.rentShare > 30 ? "Above" : "Within"} the common 30% budgeting guideline
                  </Pill>
                  <Pill tone={budget.remaining < 0 ? "danger" : "ok"}>
                    {budget.remaining < 0 ? "Costs exceed income" : "Income covers listed costs"}
                  </Pill>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  The 30% figure is a general budgeting rule of thumb, not a legal or lending standard.
                </p>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Add your monthly income to see this assessment.</p>
          )}
        </Card>
      </div>

      {/* 4. Stress test */}
      {scenarios.length > 0 && (
        <Card title="Financial Stress Test" icon={ShieldAlert} className="mt-6">
          <p className="-mt-2 mb-4 text-sm text-muted-foreground">Starting from the proposed rent.</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {scenarios.map((s, idx) => {
              const neg = s.budget.remaining < 0;
              return (
                <div key={s.name} className={cn("rounded-2xl border p-4", idx === 0 ? "border-primary/40 bg-teal-soft/50" : "border-border")}>
                  <p className="text-sm font-medium">{s.name}</p>
                  <p className="mt-3 text-xs text-muted-foreground">Remaining each month</p>
                  <p className={cn("font-display text-2xl font-semibold", neg && "text-destructive")}>{fmt(s.budget.remaining)}</p>
                  <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                    <p>Income {fmt(s.budget.income)}</p>
                    <p>Rent {fmt(s.budget.rent)}</p>
                    <p>Rent share {s.budget.rentShare.toFixed(1)}%</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* 5. Housing options */}
      <Card title="Housing Options" icon={Scale} className="mt-6">
        {!comparable && (
          <div className="-mt-1 mb-5 flex items-start gap-3 rounded-2xl border border-amber-400/60 bg-amber-50 px-4 py-3 text-sm">
            <Info className="mt-0.5 size-4 shrink-0 text-amber-600" />
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">No option recommended yet.</span> Some
              comparison data is missing, so the options are shown side by side for your review only.
            </p>
          </div>
        )}
        <div className="grid gap-4 md:grid-cols-3">
          <OptionCard name="Stay" icon={Home} blurb="Renew at the proposed rent." costs={options.stay} currency={A.currency} />
          <OptionCard name="Negotiate" icon={Scale} blurb="Propose a different rent to your landlord." costs={options.negotiate} currency={A.currency} />
          <OptionCard name="Move" icon={Truck} blurb="Relocate to another property." costs={options.move} currency={A.currency} />
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* 6. Deadline */}
        <Card title="Deadline Tracking" icon={CalendarClock}>
          <Row label="Your reminder date (entered by you)" value={A.tenantDeadline ? fmtDate(A.tenantDeadline) : "Not entered"} />
          <Row label="Days remaining" value={deadline?.days == null ? "—" : deadline.days < 0 ? `${Math.abs(deadline.days)} days ago` : `${deadline.days} days`} strong />
          <Row label="Status" value={deadline ? <Pill tone={STATUS[deadline.status].tone}>{STATUS[deadline.status].label}</Pill> : "—"} />
          <p className="mt-4 text-xs text-muted-foreground">Source: the date you entered on the review page. It is a personal reminder, not an official or legal deadline — check the dates in your documents.</p>
        </Card>

        {/* 7. Safety */}
        <Card title="Important Safety Notices" icon={AlertTriangle}>
          <ul className="space-y-3 text-sm text-muted-foreground">
            <li>Legal compliance stays <span className="font-medium text-foreground">“Not determined”</span> unless verified information is available.</li>
            <li>Missing market data is clearly marked — we don&apos;t estimate it.</li>
            <li>We never invent financial or property information.</li>
            <li>All recommendations are for your review. Nothing is sent without your approval.</li>
          </ul>
        </Card>
      </div>

      <div className="mt-10">
        <Link to="/review" className="inline-flex items-center gap-2 rounded-full border border-border px-6 py-3 font-medium transition hover:bg-secondary">
          <ArrowLeft className="size-4" /> Back to Review
        </Link>
      </div>
    </main>
  );
}

function OptionCard({ name, icon: Icon, blurb, costs, currency }: { name: string; icon: LucideIcon; blurb: string; costs: OptionCosts; currency: string }) {
  const fmt = (n: number | null) => formatAmount(n, currency);
  return (
    <div className="flex flex-col rounded-2xl border border-border p-5">
      <div className="flex items-center gap-2">
        <Icon className="size-5 text-primary" />
        <h3 className="font-display text-lg font-semibold">{name}</h3>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{blurb}</p>
      <div className="mt-3">
        <Row label="Monthly cost" value={fmt(costs.monthly)} muted={costs.monthly === null} />
        <Row label="First-year cost" value={fmt(costs.firstYear)} muted={costs.firstYear === null} />
        <Row label="Moving expenses" value={fmt(costs.moving)} muted={costs.moving === null} />
      </div>
      {costs.missing.length > 0 && (
        <p className="mt-3 text-xs text-amber-700">Missing: {costs.missing.join(", ")}</p>
      )}
    </div>
  );
}
