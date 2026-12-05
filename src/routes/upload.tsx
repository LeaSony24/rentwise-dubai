import { createFileRoute, Link } from "@tanstack/react-router";
import { Home } from "lucide-react";

import { DocumentUpload } from "@/components/upload/document-upload";

export const Route = createFileRoute("/upload")({
  head: () => ({
    meta: [
      { title: "Document Upload — RentWise Dubai" },
      {
        name: "description",
        content:
          "Upload your tenancy agreement and rental renewal notice so RentWise Dubai can prepare your rent renewal assessment.",
      },
      { property: "og:title", content: "Document Upload — RentWise Dubai" },
      {
        property: "og:description",
        content: "Add your tenancy agreement and renewal notice as PDFs to begin your assessment.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DocumentUploadRoute,
});

function DocumentUploadRoute() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-accent text-primary">
              <Home className="size-5" />
            </span>
            <span className="font-display text-xl font-semibold tracking-tight">
              RentWise<span className="text-primary"> Dubai</span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full bg-teal-soft px-3.5 py-1.5 text-xs font-medium text-accent sm:inline-flex">
              Step 1 of 3 · Share your documents
            </span>
            <Link
              to="/"
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Back to home
            </Link>
          </div>
        </nav>
      </header>

      <DocumentUpload />

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-muted-foreground sm:flex-row">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-accent text-primary">
              <Home className="size-5" />
            </span>
            <span className="font-display text-xl font-semibold tracking-tight">
              RentWise<span className="text-primary"> Dubai</span>
            </span>
          </Link>
          <p>RentWise provides guidance only and is not legal advice.</p>
        </div>
      </footer>
    </div>
  );
}
