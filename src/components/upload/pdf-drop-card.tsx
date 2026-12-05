import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, FileText, RefreshCw, Trash2, UploadCloud } from "lucide-react";

import { Progress } from "@/components/ui/progress";
import { MAX_PDF_LABEL, PDF_ACCEPT, formatFileSize, pdfFileError } from "@/lib/pdf-file";
import { cn } from "@/lib/utils";

type UploadStatus = "idle" | "uploading" | "ready";

type PdfDropCardProps = {
  title: string;
  description: string;
  /** Accessible name of the hidden file input, used by tests and screen readers. */
  inputLabel: string;
  file: File | null;
  onFileChange: (file: File | null) => void;
};

const PROGRESS_STEP = 10;
const PROGRESS_TICK_MS = 80;

export function PdfDropCard({ title, description, inputLabel, file, onFileChange }: PdfDropCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<UploadStatus>("idle");

  // Frontend-only simulation: no document leaves the browser until a backend is wired up.
  useEffect(() => {
    if (!file) {
      setProgress(0);
      setStatus("idle");
      return;
    }

    setStatus("uploading");
    setProgress(0);

    let pct = 0;
    const id = window.setInterval(() => {
      pct = Math.min(100, pct + PROGRESS_STEP);
      setProgress(pct);
      if (pct >= 100) {
        window.clearInterval(id);
        setStatus("ready");
      }
    }, PROGRESS_TICK_MS);

    return () => window.clearInterval(id);
  }, [file]);

  const openPicker = () => inputRef.current?.click();

  const handleFile = (picked: File | undefined) => {
    if (!picked) return;

    const rejection = pdfFileError(picked);
    if (rejection) {
      setError(rejection);
      onFileChange(null);
      return;
    }

    setError(null);
    onFileChange(picked);
  };

  const clearFile = () => {
    setError(null);
    onFileChange(null);
  };

  return (
    <div
      className={cn(
        "flex h-full flex-col rounded-3xl border border-border bg-card p-6 shadow-card transition",
        error && "border-destructive/50",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-teal-soft text-primary">
            <FileText className="size-5" />
          </span>
          <div>
            <h3 className="font-semibold">{title}</h3>
            <p className="mt-0.5 text-xs uppercase tracking-wider text-muted-foreground">
              PDF only · up to {MAX_PDF_LABEL}
            </p>
          </div>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-3 py-1 text-xs font-medium",
            file ? "bg-teal-soft text-accent" : "bg-secondary text-muted-foreground",
          )}
        >
          {file ? "Added" : "Needed"}
        </span>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{description}</p>

      {!file && (
        <div
          role="button"
          tabIndex={0}
          aria-label={`Browse files for ${title}`}
          onClick={openPicker}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              openPicker();
            }
          }}
          onDragEnter={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(event) => {
            event.preventDefault();
            setDragging(false);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const [picked] = Array.from(event.dataTransfer.files);
            handleFile(picked);
          }}
          className={cn(
            "mt-5 flex flex-1 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-5 py-10 text-center outline-none transition focus-visible:ring-2 focus-visible:ring-ring",
            dragging
              ? "border-primary bg-teal-soft"
              : "border-border bg-secondary/40 hover:border-primary/50 hover:bg-teal-soft/50",
            error && "border-destructive/50 bg-destructive/5",
          )}
        >
          <UploadCloud className="size-6 text-primary" />
          <p className="text-sm font-medium">Drag &amp; drop your PDF here</p>
          <p className="text-xs text-muted-foreground">
            or <span className="font-medium text-primary">browse files</span>
          </p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={PDF_ACCEPT}
        aria-label={inputLabel}
        className="sr-only"
        onChange={(event) => {
          const [picked] = Array.from(event.target.files ?? []);
          handleFile(picked);
          // Allows re-picking the same file, e.g. when replacing a document.
          event.target.value = "";
        }}
      />

      {file && (
        <div className="mt-5 flex-1 rounded-2xl border border-border bg-secondary/40 p-4">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-card text-primary shadow-card">
              <FileText className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium" title={file.name}>
                {file.name}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {formatFileSize(file.size)} · PDF
              </p>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs">
              <span className={cn("flex items-center gap-1.5", status === "ready" && "text-primary")}>
                {status === "ready" && <CheckCircle2 className="size-3.5" />}
                {status === "ready" ? "Ready" : "Uploading…"}
              </span>
              <span className="tabular-nums text-muted-foreground">{progress}%</span>
            </div>
            <Progress value={progress} className="mt-1.5 h-1.5 bg-primary/10" />
          </div>

          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={openPicker}
              aria-label={`Replace ${title}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium transition hover:bg-secondary"
            >
              <RefreshCw className="size-3.5" /> Replace
            </button>
            <button
              type="button"
              onClick={clearFile}
              aria-label={`Remove ${title}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium transition hover:border-destructive/40 hover:text-destructive"
            >
              <Trash2 className="size-3.5" /> Remove
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 flex items-start gap-2 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
