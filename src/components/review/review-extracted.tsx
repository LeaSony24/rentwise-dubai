import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, CheckCircle2, FlaskConical } from "lucide-react";

import {
  SYNTHETIC_EXTRACTION,
  documentMismatches,
  isBlank,
  missingImportantFields,
  type ReviewField,
  type ReviewValues,
} from "@/lib/review-fields";
import { cn } from "@/lib/utils";

type FieldDef = { key: ReviewField; label: string; type?: "text" | "date"; hint?: string };

const SECTIONS: { title: string; fields: FieldDef[] }[] = [
  {
    title: "Tenant and Landlord Details",
    fields: [
      { key: "tenantNameAgreement", label: "Tenant name", hint: "From tenancy agreement" },
      { key: "tenantNameNotice", label: "Tenant name", hint: "From renewal notice" },
      { key: "landlordName", label: "Landlord name" },
    ],
  },
  {
    title: "Property Details",
    fields: [
      { key: "propertyAddressAgreement", label: "Property address", hint: "From tenancy agreement" },
      { key: "propertyAddressNotice", label: "Property address", hint: "From renewal notice" },
      { key: "propertyType", label: "Property type", hint: "If available" },
    ],
  },
  {
    title: "Tenancy Agreement Details",
    fields: [
      { key: "contractStartDate", label: "Contract start date", type: "date" },
      { key: "contractEndDate", label: "Contract end date", type: "date" },
      { key: "currentAnnualRent", label: "Current annual rent" },
      { key: "securityDeposit", label: "Security deposit" },
      { key: "currency", label: "Currency" },
    ],
  },
  {
    title: "Renewal Notice Details",
    fields: [
      { key: "proposedAnnualRent", label: "Proposed annual rent" },
      { key: "noticeReceivedDate", label: "Notice received date", type: "date" },
    ],
  },
];

const LABELS = Object.fromEntries(
  SECTIONS.flatMap((s) => s.fields.map((f) => [f.key, f.hint ? `${f.label} (${f.hint.toLowerCase()})` : f.label])),
) as Record<ReviewField, string>;

export function ReviewExtracted() {
  const [values, setValues] = useState<ReviewValues>(SYNTHETIC_EXTRACTION);
  const [reviewed, setReviewed] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const navigate = useNavigate();

  const missing = missingImportantFields(values);
  const mismatch = documentMismatches(values);

  const update = (key: ReviewField, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setConfirmed(false);
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-14 md:py-20">
      <h1 className="max-w-3xl font-display text-4xl font-semibold leading-[1.08] tracking-tight md:text-5xl">
        Review Extracted Information
      </h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
        Check each detail below and correct anything that doesn&apos;t match your documents. Your
        assessment uses only the information you confirm here.
      </p>

      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-dashed border-primary/50 bg-teal-soft px-5 py-4 text-sm">
        <FlaskConical className="mt-0.5 size-5 shrink-0 text-primary" />
        <p className="text-accent">
          <span className="font-medium">Sample data only.</span> Document reading isn&apos;t connected
          yet, so these values are synthetic placeholders — not taken from your files and not a real
          tenant.
        </p>
      </div>

      {(mismatch.tenantName || mismatch.propertyAddress) && (
        <div role="alert" className="mt-4 flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/5 px-5 py-4 text-sm">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
          <div>
            <p className="font-medium text-foreground">Your documents don&apos;t match</p>
            <ul className="mt-1 list-disc pl-5 text-muted-foreground">
              {mismatch.tenantName && <li>The tenant name differs between the two documents.</li>}
              {mismatch.propertyAddress && <li>The property address differs between the two documents.</li>}
            </ul>
            <p className="mt-1 text-muted-foreground">
              We haven&apos;t changed either value. Please check your documents and correct the fields if needed.
            </p>
          </div>
        </div>
      )}

      {missing.length > 0 && (
        <div role="alert" className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-400/60 bg-amber-50 px-5 py-4 text-sm">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-medium text-foreground">Important information is missing</p>
            <p className="mt-1 text-muted-foreground">
              Please add: {missing.map((k) => LABELS[k]).join(", ")}.
            </p>
          </div>
        </div>
      )}

      <div className="mt-10 grid gap-5">
        {SECTIONS.map((section) => (
          <section key={section.title} className="rounded-3xl border border-border bg-card p-6 shadow-card">
            <h2 className="font-display text-xl font-semibold">{section.title}</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {section.fields.map((f) => {
                const value = values[f.key];
                const notFound = isBlank(value);
                const id = `field-${f.key}`;
                return (
                  <div key={f.key} className="min-w-0">
                    <label htmlFor={id} className="text-sm font-medium">
                      {f.label}
                      {f.hint && <span className="ml-1.5 font-normal text-muted-foreground">· {f.hint}</span>}
                    </label>
                    <input
                      id={id}
                      type={f.type ?? "text"}
                      value={value ?? ""}
                      onChange={(e) => update(f.key, e.target.value)}
                      aria-label={LABELS[f.key]}
                      className={cn(
                        "mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-hidden transition focus:border-primary focus:ring-3 focus:ring-ring/30",
                        notFound && "border-dashed",
                      )}
                    />
                    {notFound && <p className="mt-1 text-xs text-muted-foreground">Not found in document</p>}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <label className="mt-8 flex items-start gap-3 rounded-2xl border border-border bg-secondary px-5 py-4 text-sm">
        <input
          type="checkbox"
          checked={reviewed}
          onChange={(e) => {
            setReviewed(e.target.checked);
            setConfirmed(false);
          }}
          className="mt-0.5 size-4 accent-[var(--primary)]"
        />
        <span>I have reviewed these details and they match my documents.</span>
      </label>

      {confirmed && (
        <p role="status" className="mt-4 flex items-center gap-2 text-sm text-primary">
          <CheckCircle2 className="size-4" /> Information confirmed. The assessment step is coming next.
        </p>
      )}

      <div className="mt-8 flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          to="/upload"
          className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-6 py-3 font-medium transition hover:bg-secondary"
        >
          <ArrowLeft className="size-4" /> Back to Documents
        </Link>
        <button
          type="button"
          disabled={!reviewed}
          onClick={() => {
            setConfirmed(true);
            navigate({ to: "/assessment" });
          }}
          className={cn(
            "inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 font-medium text-primary-foreground shadow-lift transition",
            reviewed ? "hover:-translate-y-0.5" : "cursor-not-allowed opacity-50 shadow-none",
          )}
        >
          <CheckCircle2 className="size-4" /> Confirm Information
        </button>
      </div>
    </main>
  );
}
