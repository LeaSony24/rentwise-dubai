import { useState } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";

import { PdfDropCard } from "@/components/upload/pdf-drop-card";
import { isValidPdf } from "@/lib/pdf-file";
import { cn } from "@/lib/utils";

export function DocumentUpload() {
  const [agreement, setAgreement] = useState<File | null>(null);
  const [notice, setNotice] = useState<File | null>(null);

  const canContinue = isValidPdf(agreement) && isValidPdf(notice);

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-14 md:py-20">
      <h1 className="max-w-3xl font-display text-4xl font-semibold leading-[1.08] tracking-tight md:text-5xl">
        Let&apos;s understand your rental renewal.
      </h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
        Upload your tenancy agreement and your rental renewal notice. Together they tell us what you
        pay today, what you are being asked to pay next, and the dates that matter — so we can
        prepare your renewal assessment without you typing any of it in by hand.
      </p>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <PdfDropCard
          title="Tenancy Agreement"
          description="The signed contract between you and your landlord or agent, showing your current rent and term."
          inputLabel="Upload tenancy agreement PDF"
          file={agreement}
          onFileChange={setAgreement}
        />
        <PdfDropCard
          title="Rental Renewal Notice"
          description="The notice asking you to renew, showing the proposed rent and the date your renewal is due."
          inputLabel="Upload rental renewal notice PDF"
          file={notice}
          onFileChange={setNotice}
        />
      </div>

      <div className="mt-8 flex items-start gap-3 rounded-2xl border border-border bg-secondary px-5 py-4">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
        <p className="text-sm leading-relaxed text-muted-foreground">
          Your documents are used to prepare your rental renewal assessment.
        </p>
      </div>

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {canContinue
            ? "Both documents added — you can continue."
            : "Add both documents as PDFs to continue."}
        </p>
        <button
          type="button"
          disabled={!canContinue}
          className={cn(
            "inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 font-medium text-primary-foreground shadow-lift transition",
            canContinue ? "hover:-translate-y-0.5" : "cursor-not-allowed opacity-50 shadow-none",
          )}
        >
          Continue to Assessment <ArrowRight className="size-4" />
        </button>
      </div>
    </main>
  );
}
