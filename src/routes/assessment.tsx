import { createFileRoute, Link } from "@tanstack/react-router";
import { Home } from "lucide-react";

import { AssessmentDashboard } from "@/components/assessment/assessment-dashboard";

export const Route = createFileRoute("/assessment")({
  head: () => ({
    meta: [
      { title: "Rent Renewal Assessment — RentWise Dubai" },
      {
        name: "description",
        content: "Your rent renewal assessment: rent change, affordability, stress test, options and deadline.",
      },
      { property: "og:title", content: "Rent Renewal Assessment — RentWise Dubai" },
      {
        property: "og:description",
        content: "Review your rent renewal assessment.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AssessmentRoute,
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

function AssessmentRoute() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <Logo />
          <span className="hidden rounded-full bg-teal-soft px-3.5 py-1.5 text-xs font-medium text-accent sm:inline-flex">
            Step 3 of 3 · Your assessment
          </span>
        </nav>
      </header>
      <AssessmentDashboard />
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-muted-foreground sm:flex-row">
          <Logo />
          <p>RentWise provides guidance only and is not legal advice.</p>
        </div>
      </footer>
    </div>
  );
}
