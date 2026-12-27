import Link from "next/link";
import {
  ArrowRight,
  AlertTriangle,
  Activity,
  GitCompareArrows,
  BookOpen,
  Bell,
  CheckCircle2,
  ShieldCheck,
  Calculator,
  Unplug,
  FileWarning,
  TrendingDown,
  CopyX,
  DollarSign,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

const PAIN_POINTS = [
  {
    icon: Unplug,
    title: "Disconnected actuals",
    body: "Bank balances, Stripe MRR, and payroll sit in separate tabs, making static spreadsheets stale the moment you close them.",
  },
  {
    icon: FileWarning,
    title: "Broken formulas & silent errors",
    body: "One bad cell reference or unvalidated growth input breaks your entire runway model and creates dangerous false confidence.",
  },
  {
    icon: TrendingDown,
    title: "Static number vs. cash curve",
    body: "A single \"14 months left\" headline hides the actual cash trough. Founders need the month-by-month curve and low-point alerts.",
  },
  {
    icon: CopyX,
    title: "Scenario version chaos",
    body: "Duplicated tabs like Final_v3_REAL.xlsx make board comparisons painful and strip away where each assumption came from.",
  },
  {
    icon: DollarSign,
    title: "The $1,000/mo pricing gap",
    body: "Enterprise FP&A suites like Runway ($500-$1,500+/mo) and Mosaic price out pre-seed, seed, and bootstrapped teams.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Enter validated actuals",
    body: "Drop in cash on hand, MRR, monthly burn, and growth rates. Every input is checked for finite, non-negative bounds before any math runs.",
  },
  {
    step: "02",
    title: "Compare assumption-traced scenarios",
    body: "Clone Base, Lean, and Hiring plans side-by-side with explicit provenance notes so every board update is auditable.",
  },
  {
    step: "03",
    title: "Catch cash low points early",
    body: "Set a custom low-cash threshold and log MRR, expenses, and one-off events in your ledger with instant CSV export.",
  },
];

const FEATURES = [
  {
    icon: Activity,
    title: "Runway Dashboard",
    body: "Live KPI cards (Runway, Net Burn, Burn Multiple, Default Alive) paired with an interactive SVG monthly cash curve and low-point warning banner.",
  },
  {
    icon: GitCompareArrows,
    title: "Scenario Lab",
    body: "Model hiring plans, spend cuts, and revenue growth side-by-side with multi-line cash curve overlays and assumption provenance.",
  },
  {
    icon: BookOpen,
    title: "Cash Ledger",
    body: "Track MRR payouts, payroll, cloud bills, and one-off cash events. Filter by type or category, delete entries, and export clean CSVs.",
  },
  {
    icon: Bell,
    title: "Threshold Alerts",
    body: "Define your minimum comfortable cash balance. AliveLedger flags the exact month, projected balance, and shortfall before it arrives.",
  },
];

const HERO_PATH =
  "M 24 44 L 68 50 L 112 58 L 156 68 L 200 79 L 244 92 L 288 103 L 332 112 L 376 118 L 420 120 L 464 117 L 508 108";
const HERO_AREA = `${HERO_PATH} L 508 175 L 24 175 Z`;

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="hover:opacity-90 transition-opacity">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm text-slate-400">
            <a href="#pain-points" className="hover:text-white transition-colors">
              Why AliveLedger
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How it works
            </a>
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/sign-in"
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-white transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/sign-up"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
            >
              Get started
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-slate-900">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.12),transparent_60%)]" />
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24 grid gap-12 lg:grid-cols-12 lg:items-center relative">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Deterministic calculations, not financial advice
              </div>

              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1]">
                Founder-grade runway and cash snapshots without the{" "}
                <span className="text-emerald-400">$1,000/mo FP&amp;A bill</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-400 leading-relaxed max-w-xl">
                Built for pre-seed, seed, and bootstrapped founders. Validate your inputs,
                spot cash low points on a dynamic monthly curve, and compare
                assumption-traced hiring scenarios without spreadsheet chaos.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/sign-up"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
                >
                  Get started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/sign-in"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/sign-in?demo=1"
                  className="inline-flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium text-emerald-300 hover:text-emerald-200 transition-colors"
                >
                  Try live workspace
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  No credit card
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Auditable math engine
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Instant demo account
                </span>
              </div>
            </div>

            {/* Hero Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-2xl shadow-black/50 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-400">Acme Labs · Seed Snapshot</p>
                    <p className="text-sm font-semibold text-white">18-Month Cash Projection</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                    <AlertTriangle className="h-3 w-3" />
                    Low-cash watch
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { label: "Runway", value: "18+ mo", color: "text-emerald-400" },
                    { label: "Net Burn", value: "$34K", color: "text-orange-300" },
                    { label: "Burn Mult", value: "0.7x", color: "text-emerald-400" },
                    { label: "Default Alive", value: "Yes", color: "text-emerald-400" },
                  ].map((k) => (
                    <div key={k.label} className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                      <p className="text-[11px] text-slate-500">{k.label}</p>
                      <p className={`mt-1 text-lg font-bold font-mono ${k.color}`}>{k.value}</p>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-slate-800/90 bg-slate-950/80 p-3">
                  <svg viewBox="0 0 532 190" className="w-full h-auto" aria-label="Sample cash curve preview">
                    <defs>
                      <linearGradient id="heroGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
                      </linearGradient>
                    </defs>
                    {[40, 85, 130, 175].map((y) => (
                      <line key={y} x1="24" y1={y} x2="508" y2={y} stroke="#1e293b" strokeWidth="1" />
                    ))}
                    <line x1="24" y1="115" x2="508" y2="115" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="5 4" />
                    <text x="504" y="109" textAnchor="end" className="fill-amber-400 text-[9px] font-mono">
                      Alert $250K
                    </text>
                    <path d={HERO_AREA} fill="url(#heroGrad)" />
                    <path d={HERO_PATH} fill="none" stroke="#10b981" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="420" cy="120" r="4.5" fill="#f59e0b" stroke="#020617" strokeWidth="2" />
                    <text x="420" y="139" textAnchor="middle" className="fill-slate-400 text-[9px] font-mono">
                      Trough M10
                    </text>
                    <text x="24" y="186" className="fill-slate-500 text-[9px] font-mono">M1</text>
                    <text x="266" y="186" textAnchor="middle" className="fill-slate-500 text-[9px] font-mono">M9</text>
                    <text x="508" y="186" textAnchor="end" className="fill-slate-500 text-[9px] font-mono">M18</text>
                  </svg>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Source: Live Snapshot (validated inputs)</span>
                  <span className="font-mono text-emerald-400">Breakeven M11</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pain Points */}
        <section id="pain-points" className="border-b border-slate-900 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                Built from real founder complaints
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Spreadsheets break quietly. FP&amp;A suites cost too much.
              </h2>
              <p className="text-slate-400 text-sm sm:text-base">
                AliveLedger focuses on the five failure modes early-stage founders hit before hiring a CFO.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {PAIN_POINTS.map(({ icon: Icon, title, body }) => (
                <div
                  key={title}
                  className="rounded-xl border border-slate-800/90 bg-slate-900/60 p-5 space-y-2.5"
                >
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-emerald-400">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <h3 className="text-sm font-semibold text-white">{title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{body}</p>
                </div>
              ))}

              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-300">
                    <Calculator className="h-4.5 w-4.5" />
                  </div>
                  <h3 className="text-sm font-semibold text-white">Auditable from line one</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    No opaque AI math. Our projection engine mirrors the unit-tested Python utility in <code className="font-mono text-xs text-emerald-300">tools/runway.py</code>.
                  </p>
                </div>
                <Link
                  href="/sign-in?demo=1"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-emerald-200"
                >
                  Inspect the live workspace
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="border-b border-slate-900 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                How it works
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                From raw bank numbers to board-ready clarity in three steps
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {HOW_IT_WORKS.map((item) => (
                <div key={item.step} className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 space-y-3">
                  <span className="font-mono text-xs font-semibold text-emerald-400">
                    STEP {item.step}
                  </span>
                  <h3 className="text-base font-semibold text-white">{item.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Feature Cards */}
        <section id="features" className="border-b border-slate-900 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2 max-w-xl">
                <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                  Full Workspace
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Everything early-stage teams need to manage cash
                </h2>
              </div>
              <Link
                href="/sign-up"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 hover:text-emerald-300"
              >
                Create free workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              {FEATURES.map(({ icon: Icon, title, body }) => (
                <div
                  key={title}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 flex gap-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-400 ring-1 ring-emerald-500/20">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-semibold text-white">{title}</h3>
                    <p className="text-sm text-slate-400 leading-relaxed">{body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Honest Note & Bottom CTA */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 text-center space-y-6">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 sm:p-10 space-y-5">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Know your true cash trough before your next hire
              </h2>
              <p className="text-sm sm:text-base text-slate-400 max-w-xl mx-auto">
                Jump straight into the live workspace with the demo account, or create your own
                to model real numbers in under two minutes.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <Link
                  href="/sign-up"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
                >
                  Get started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/sign-in?demo=1"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
                >
                  Try live workspace
                </Link>
              </div>
              <p className="pt-2 text-xs text-slate-500">
                Honest note: AliveLedger performs deterministic calculations from your own numbers. It is not financial, tax, or investment advice.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-900 py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <BrandLogo compact />
            <span>AliveLedger · Deterministic founder finance</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/sign-in" className="hover:text-slate-300 transition-colors">
              Sign in
            </Link>
            <Link href="/sign-up" className="hover:text-slate-300 transition-colors">
              Sign up
            </Link>
            <Link href="/app" className="hover:text-slate-300 transition-colors">
              Workspace
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
