import { createFileRoute, Link } from "@tanstack/react-router";
import { Home } from "lucide-react";

import { ReviewExtracted } from "@/components/review/review-extracted";

export const Route = createFileRoute("/review")({
  head: () => ({
    meta: [
      { title: "Review Extracted Information — RentWise Dubai" },
      {
        name: "description",
        content: "Check and correct the details taken from your tenancy agreement and renewal notice.",
      },
      { property: "og:title", content: "Review Extracted Information — RentWise Dubai" },
      {
        property: "og:description",
        content: "Review and confirm the details from your rental documents before your assessment.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReviewRoute,
});

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-xl bg-accent text-primary">
        <Home className="size-5" />
      </span>
      <span className="font-display text-xl font-semibold tracking-tight">
        RentWise<span className="text-primary"> Dubai</span>
      </span>
    </Link>
  );
}

function ReviewRoute() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <Logo />
          <span className="hidden rounded-full bg-teal-soft px-3.5 py-1.5 text-xs font-medium text-accent sm:inline-flex">
            Step 2 of 3 · Review your details
          </span>
        </nav>
      </header>
      <ReviewExtracted />
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-muted-foreground sm:flex-row">
          <Logo />
          <p>RentWise provides guidance only and is not legal advice.</p>
        </div>
      </footer>
    </div>
  );
}
