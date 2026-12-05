import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight, BarChart3, BellRing, CalendarClock, CheckCircle2, FileSearch, Home, Lock,
  MessageSquareText, ShieldCheck, Signpost, Wallet, UserCheck, Scale,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "RentWise Dubai — Your rent renewal, made clear" },
      { name: "description", content: "AI-powered assistant helping Dubai tenants understand, evaluate and negotiate their rent renewal." },
      { property: "og:title", content: "RentWise Dubai — Your rent renewal, made clear" },
      { property: "og:description", content: "Understand your renewal, check affordability, explore options and negotiate with confidence." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const features = [
  { icon: FileSearch, title: "Document Analysis", text: "Upload your tenancy contract and renewal notice to see the key terms, dates and amounts in plain language." },
  { icon: BarChart3, title: "Rent Assessment", text: "Review your proposed rent alongside the information you provide, so you can see what is changing and why." },
  { icon: Wallet, title: "Affordability Insights", text: "See how your renewal fits your income, savings and monthly commitments." },
  { icon: Scale, title: "Financial Stress Testing", text: "Explore what-if scenarios, like an income dip or unexpected cost, before you commit." },
  { icon: Signpost, title: "Stay, Negotiate or Move", text: "Compare your options side by side with clear trade-offs for each path." },
  { icon: MessageSquareText, title: "AI Negotiation Assistant", text: "Draft polite, well-structured messages to your landlord that you review and edit." },
  { icon: CalendarClock, title: "Renewal Deadline Tracking", text: "Keep your renewal dates in view with reminders so nothing slips by." },
];

const steps = [
  { n: "01", title: "Share your documents", text: "Add your contract and renewal notice." },
  { n: "02", title: "Understand your position", text: "Get a clear summary and affordability view." },
  { n: "03", title: "Choose your path", text: "Decide to stay, negotiate or move, on your terms." },
];

const trust = [
  { icon: UserCheck, title: "You remain in control", text: "Every decision about your tenancy is yours. RentWise offers guidance, never decisions on your behalf." },
  { icon: Lock, title: "Nothing sent without approval", text: "No negotiation message is ever sent to a landlord or agent without your explicit approval." },
  { icon: ShieldCheck, title: "No assumed compliance", text: "Legal compliance is not assumed without verified information. We flag what still needs confirming." },
];

function Logo() {
  return (
    <a href="#home" className="flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-xl bg-accent text-primary"><Home className="size-5" /></span>
      <span className="font-display text-xl font-semibold tracking-tight">RentWise<span className="text-primary"> Dubai</span></span>
    </a>
  );
}

function Index() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <Logo />
          <div className="hidden items-center gap-8 text-sm font-medium text-muted-foreground md:flex">
            <a href="#home" className="transition-colors hover:text-foreground">Home</a>
            <a href="#how-it-works" className="transition-colors hover:text-foreground">How It Works</a>
            <a href="#features" className="transition-colors hover:text-foreground">Features</a>
          </div>
          <Link to="/upload" className="shrink-0 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-foreground transition hover:opacity-90">Get Started</Link>
        </nav>
      </header>

      <main>
        <section id="home" className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-16 md:pt-24 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-teal-soft px-3.5 py-1.5 text-xs font-medium text-accent">
              <span className="size-1.5 rounded-full bg-primary" /> AI-powered renewal assistant for Dubai tenants
            </span>
            <h1 className="mt-6 font-display text-5xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
              Your Dubai Rent Renewal, <span className="text-primary">Made Clear.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Understand your rent renewal, evaluate your finances, explore your options and negotiate with confidence.
            </p>
            <div id="get-started" className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link to="/upload" className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 font-medium text-primary-foreground shadow-lift transition hover:-translate-y-0.5">
                Start My Assessment <ArrowRight className="size-4" />
              </Link>
              <a href="#how-it-works" className="inline-flex items-center justify-center rounded-full border border-border bg-card px-7 py-3.5 font-medium transition hover:bg-secondary">
                Explore How It Works
              </a>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-teal-soft/60 blur-2xl" />
            <div className="rounded-3xl border border-border bg-card p-6 shadow-lift">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Renewal overview</p>
                  <p className="mt-1 font-display text-xl font-semibold">Example apartment</p>
                </div>
                <span className="rounded-full bg-teal-soft px-3 py-1 text-xs font-medium text-accent">Sample</span>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-secondary p-4">
                  <p className="text-xs text-muted-foreground">Current rent</p>
                  <p className="mt-1 text-lg font-semibold">AED —</p>
                </div>
                <div className="rounded-2xl bg-secondary p-4">
                  <p className="text-xs text-muted-foreground">Proposed rent</p>
                  <p className="mt-1 text-lg font-semibold">AED —</p>
                </div>
              </div>
              <div className="mt-4 rounded-2xl border border-border p-4">
                <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">Affordability</span><span className="font-medium">Add your details</span></div>
                <div className="mt-3 h-2 rounded-full bg-secondary"><div className="h-2 w-2/3 rounded-full bg-primary" /></div>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm">
                {["Documents reviewed", "Options compared", "Message drafted — awaiting your approval"].map((t) => (
                  <li key={t} className="flex items-center gap-2.5"><CheckCircle2 className="size-4 shrink-0 text-primary" />{t}</li>
                ))}
              </ul>
              <div className="mt-5 flex items-center gap-2.5 rounded-2xl bg-accent px-4 py-3 text-sm text-accent-foreground">
                <BellRing className="size-4 shrink-0 text-primary" /> Renewal reminder set
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="border-y border-border bg-card/60">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <p className="text-sm font-medium text-primary">How it works</p>
            <h2 className="mt-2 max-w-xl font-display text-4xl font-semibold tracking-tight">Three steps to a confident renewal</h2>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {steps.map((s) => (
                <div key={s.n} className="rounded-3xl border border-border bg-background p-7">
                  <span className="font-display text-3xl font-semibold text-primary">{s.n}</span>
                  <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
                  <p className="mt-2 text-muted-foreground">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl px-5 py-24">
          <p className="text-sm font-medium text-primary">Features</p>
          <h2 className="mt-2 max-w-2xl font-display text-4xl font-semibold tracking-tight">Everything you need to approach your renewal clearly</h2>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="group rounded-3xl border border-border bg-card p-7 shadow-card transition hover:-translate-y-1 hover:shadow-lift">
                <span className="grid size-11 place-items-center rounded-2xl bg-teal-soft text-primary"><f.icon className="size-5" /></span>
                <h3 className="mt-5 text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="px-5 pb-24">
          <div className="mx-auto max-w-6xl rounded-[2rem] bg-accent px-6 py-16 text-accent-foreground md:px-14">
            <p className="text-sm font-medium text-primary">Trust & safety</p>
            <h2 className="mt-2 max-w-2xl font-display text-4xl font-semibold tracking-tight">Built to support you, never to act without you</h2>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {trust.map((t) => (
                <div key={t.title} className="rounded-3xl border border-accent-foreground/10 bg-accent-foreground/5 p-7">
                  <t.icon className="size-6 text-primary" />
                  <h3 className="mt-4 text-lg font-semibold">{t.title}</h3>
                  <p className="mt-2 leading-relaxed text-accent-foreground/70">{t.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-muted-foreground sm:flex-row">
          <Logo />
          <p>RentWise provides guidance only and is not legal advice.</p>
        </div>
      </footer>
    </div>
  );
}
