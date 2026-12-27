"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Sparkles,
  SlidersHorizontal,
  X,
  Loader2,
  ShieldCheck,
  TrendingUp,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { CashCurveChart } from "@/components/CashCurveChart";
import { useWorkspaceUser } from "@/components/WorkspaceContext";
import {
  buildDeterministicAnalysis,
  DEFAULT_SETTINGS,
  DEFAULT_SNAPSHOT,
  fmtCompact,
  fmtCurrency,
  validateSnapshotInputs,
  type AnalysisResult,
  type SnapshotInputs,
  type WorkspaceSettings,
} from "@/lib/finance";
import { useWorkspaceStore } from "@/hooks/useWorkspaceStore";

const urgencyStyles: Record<string, string> = {
  immediate: "bg-red-500/15 text-red-300 border-red-500/30",
  soon: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  planned: "bg-sky-500/15 text-sky-300 border-sky-500/30",
};

const categoryStyles: Record<string, string> = {
  Revenue: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  Costs: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  Fundraising: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  Hiring: "bg-blue-500/15 text-blue-300 border-blue-500/30",
};

export default function RunwayDashboardPage() {
  const user = useWorkspaceUser();
  const [snapshot, setSnapshot] = useWorkspaceStore<SnapshotInputs>(user.uid, "snapshot", DEFAULT_SNAPSHOT);
  const defaultSettings = useMemo<WorkspaceSettings>(
    () => ({
      ...DEFAULT_SETTINGS,
      companyName: user.company,
      stage: (user.stage as WorkspaceSettings["stage"]) || "Seed",
    }),
    [user.company, user.stage]
  );
  const [settings] = useWorkspaceStore<WorkspaceSettings>(user.uid, "settings", defaultSettings);
  const [draft, setDraft] = useState({
    mrr: String(DEFAULT_SNAPSHOT.mrr),
    monthlyBurn: String(DEFAULT_SNAPSHOT.monthlyBurn),
    additionalSpend: "0",
    cashOnHand: String(DEFAULT_SNAPSHOT.cashOnHand),
    growthRate: String(DEFAULT_SNAPSHOT.growthRate),
    expenseGrowth: String(DEFAULT_SNAPSHOT.expenseGrowth ?? 0),
    teamSize: String(DEFAULT_SNAPSHOT.teamSize),
    stage: DEFAULT_SNAPSHOT.stage,
    months: String(DEFAULT_SNAPSHOT.months ?? 18),
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [inputsOpen, setInputsOpen] = useState(false);
  const [aiResult, setAiResult] = useState<{
    baseline: AnalysisResult;
    result: AnalysisResult;
  } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  const deterministic = useMemo(
    () => buildDeterministicAnalysis(snapshot, settings.lowCashThreshold),
    [snapshot, settings.lowCashThreshold]
  );

  const activeResult = aiResult?.baseline === deterministic ? aiResult.result : deterministic;

  function applyInputs(e: React.FormEvent) {
    e.preventDefault();
    const validation = validateSnapshotInputs(draft);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }
    setFieldErrors({});
    setSnapshot(validation.data);
    setAiResult(null);
    setInputsOpen(false);
  }

  async function runServerAnalysis() {
    setApiError("");
    setAiLoading(true);
    try {
      const res = await fetch("/api/analyze-finances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...snapshot,
          lowCashThreshold: settings.lowCashThreshold,
        }),
      });
      const data = (await res.json()) as AnalysisResult & { error?: string };
      if (!res.ok) {
        setApiError(data.error || "Analysis failed.");
        return;
      }
      setAiResult({ baseline: deterministic, result: data });
    } catch {
      setApiError("Network error running analysis.");
    } finally {
      setAiLoading(false);
    }
  }

  const runwayTone =
    activeResult.runwayMonths >= 18
      ? "text-emerald-400"
      : activeResult.runwayMonths >= 12
        ? "text-amber-400"
        : "text-red-400";

  const burnMultTone =
    activeResult.burnMultiple <= 1.5
      ? "text-emerald-400"
      : activeResult.burnMultiple <= 2.5
        ? "text-amber-400"
        : "text-red-400";

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">
            Runway Snapshot
          </h2>
          <p className="text-sm text-slate-400">
            Deterministic {snapshot.months ?? 18}-month projection for {settings.companyName}.{" "}
            Changes persist in your browser workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            disabled={aiLoading}
            onClick={() => {
              if (!inputsOpen) {
                setDraft({
                  mrr: String(snapshot.mrr),
                  monthlyBurn: String(snapshot.monthlyBurn),
                  additionalSpend: String(snapshot.additionalSpend ?? 0),
                  cashOnHand: String(snapshot.cashOnHand),
                  growthRate: String(snapshot.growthRate),
                  expenseGrowth: String(snapshot.expenseGrowth ?? 0),
                  teamSize: String(snapshot.teamSize),
                  stage: String(snapshot.stage),
                  months: String(snapshot.months ?? settings.defaultMonths),
                });
              }
              setInputsOpen((v) => !v);
            }}
            className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 gap-2"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Edit Inputs
          </Button>
          <Button
            type="button"
            onClick={runServerAnalysis}
            disabled={aiLoading}
            className="bg-emerald-500 text-slate-950 hover:bg-emerald-400 font-semibold gap-2"
          >
            {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {aiLoading ? "Analyzing..." : "Refresh Analysis"}
          </Button>
        </div>
      </div>

      {/* Low-Cash Warning Banner */}
      {activeResult.lowCashWarning?.breached && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-amber-200">
                Cash low point warning: falls below {fmtCurrency(activeResult.lowCashWarning.threshold)} in Month{" "}
                {activeResult.lowCashWarning.month} ({activeResult.lowCashWarning.label})
              </p>
              <p className="text-xs text-amber-300/90">
                Projected trough is {fmtCurrency(activeResult.lowCashWarning.cash)} — a shortfall of{" "}
                {fmtCurrency(activeResult.lowCashWarning.shortfall)} relative to your alert threshold.
              </p>
            </div>
          </div>
          <Link
            href="/app/settings"
            className="inline-flex items-center gap-1 text-xs font-medium text-amber-200 hover:text-white shrink-0"
          >
            Adjust threshold
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {apiError && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
          {apiError}
        </div>
      )}

      {/* Validated Inputs Drawer / Panel */}
      {inputsOpen && (
        <Card className="bg-slate-900 border-slate-700/80 ring-0">
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle className="text-white">Validated Snapshot Inputs</CardTitle>
              <CardDescription className="text-slate-400">
                All numbers are validated for finite, non-negative bounds before projecting runway.
              </CardDescription>
            </div>
            <button
              type="button"
              onClick={() => setInputsOpen(false)}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Close inputs panel"
            >
              <X className="h-4 w-4" />
            </button>
          </CardHeader>
          <CardContent>
            <form onSubmit={applyInputs} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { key: "cashOnHand", label: "Cash on Hand ($)", step: "any" },
                  { key: "mrr", label: "Monthly Revenue / MRR ($)", step: "any" },
                  { key: "monthlyBurn", label: "Gross Monthly Burn ($)", step: "any" },
                  { key: "additionalSpend", label: "Hire or added monthly spend ($)", step: "any" },
                  { key: "growthRate", label: "MRR Growth (% MoM)", step: "any" },
                  { key: "expenseGrowth", label: "Expense Growth (% MoM)", step: "any" },
                  { key: "teamSize", label: "Team Size", step: "1" },
                  { key: "months", label: "Projection Horizon (mo)", step: "1" },
                ].map(({ key, label, step }) => (
                  <div key={key} className="space-y-1.5">
                    <Label htmlFor={`inp-${key}`} className="text-slate-300 text-xs">
                      {label}
                    </Label>
                    <Input
                      id={`inp-${key}`}
                      type="number"
                      step={step}
                      value={draft[key as keyof typeof draft]}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      className="bg-slate-950 border-slate-800 text-white font-mono focus-visible:ring-emerald-500"
                    />
                    {fieldErrors[key] && (
                      <p className="text-[11px] text-red-400">{fieldErrors[key]}</p>
                    )}
                  </div>
                ))}

                <div className="space-y-1.5">
                  <Label htmlFor="inp-stage" className="text-slate-300 text-xs">
                    Company Stage
                  </Label>
                  <select
                    id="inp-stage"
                    value={draft.stage}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, stage: e.target.value }))
                    }
                    className="flex h-10 w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  >
                    <option value="Pre-Seed">Pre-Seed</option>
                    <option value="Seed">Seed</option>
                    <option value="Series A">Series A</option>
                    <option value="Bootstrapped">Bootstrapped</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setInputsOpen(false)}
                  className="text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-emerald-500 text-slate-950 hover:bg-emerald-400 font-semibold"
                >
                  Validate &amp; Recalculate
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card className="bg-slate-900 border-slate-800 ring-0">
          <CardContent className="pt-1 space-y-1">
            <p className="text-xs font-medium text-slate-400">Runway</p>
            <p className={`text-3xl font-bold font-mono ${runwayTone}`}>
              {activeResult.runwayMonths}
              <span className="text-base font-medium text-slate-400 ml-1">mo</span>
            </p>
            <p className="text-[11px] text-slate-500">
              Starting cash {fmtCompact(snapshot.cashOnHand)}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800 ring-0">
          <CardContent className="pt-1 space-y-1">
            <p className="text-xs font-medium text-slate-400">Net Burn</p>
            <p className={`text-3xl font-bold font-mono ${activeResult.netBurn <= 0 ? "text-emerald-400" : "text-orange-300"}`}>
              {activeResult.netBurn <= 0 ? `+${fmtCompact(Math.abs(activeResult.netBurn))}` : fmtCompact(activeResult.netBurn)}
            </p>
            <p className="text-[11px] text-slate-500">
              {fmtCompact(snapshot.monthlyBurn + (snapshot.additionalSpend ?? 0))} exp − {fmtCompact(snapshot.mrr)} MRR
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800 ring-0">
          <CardContent className="pt-1 space-y-1">
            <p className="text-xs font-medium text-slate-400">Burn Multiple</p>
            <p className={`text-3xl font-bold font-mono ${burnMultTone}`}>
              {activeResult.burnMultiple.toFixed(1)}x
            </p>
            <p className="text-[11px] text-slate-500">
              {snapshot.growthRate}% MoM revenue growth
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800 ring-0">
          <CardContent className="pt-1 space-y-1">
            <p className="text-xs font-medium text-slate-400">Default Alive</p>
            <p className={`text-3xl font-bold ${activeResult.defaultAlive ? "text-emerald-400" : "text-red-400"}`}>
              {activeResult.defaultAlive ? "Yes" : "No"}
            </p>
            <p className="text-[11px] text-slate-500">
              {activeResult.lowPoint
                ? `Low: ${fmtCompact(activeResult.lowPoint.cash)} (M${activeResult.lowPoint.month})`
                : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Interactive SVG Cash Curve */}
      <Card className="bg-slate-900 border-slate-800 ring-0">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-white flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-400" />
              Monthly Cash Curve
            </CardTitle>
            <CardDescription className="text-slate-400">
              Hover any month to inspect MRR, net burn, and projected cash balance.
            </CardDescription>
          </div>
          <Badge className="bg-slate-800 text-slate-300 border-slate-700 self-start sm:self-auto">
            {activeResult.source === "ai" ? "AI CFO Commentary + Deterministic Math" : "Deterministic Engine"}
          </Badge>
        </CardHeader>
        <CardContent>
          <CashCurveChart
            series={[
              {
                id: "primary",
                name: "Projected Cash",
                color: "#10b981",
                rows: activeResult.forecast,
              },
            ]}
            threshold={settings.lowCashThreshold}
            height={290}
          />
        </CardContent>
      </Card>

      {/* Verdict */}
      <Card className="bg-slate-900 border-slate-800 ring-0">
        <CardContent className="pt-1 flex items-start gap-3">
          <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm text-slate-200 leading-relaxed">{activeResult.verdict}</p>
            <p className="text-[11px] text-slate-500">
              Deterministic calculations from your own numbers. Not financial advice.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Recommendations & Key Risks */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 bg-slate-900 border-slate-800 ring-0">
          <CardHeader>
            <CardTitle className="text-white">Suggested Actions</CardTitle>
            <CardDescription className="text-slate-400">
              Prioritized levers based on your runway, burn multiple, and growth rate.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeResult.recommendations.map((rec, i) => (
              <div
                key={i}
                className="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 space-y-1.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={categoryStyles[rec.category] || "bg-slate-800 text-slate-300 border-slate-700"}>
                    {rec.category}
                  </Badge>
                  <Badge className={urgencyStyles[rec.urgency] || "bg-slate-800 text-slate-300 border-slate-700"}>
                    {rec.urgency}
                  </Badge>
                </div>
                <p className="text-sm font-medium text-white">{rec.action}</p>
                <p className="text-xs text-slate-400">{rec.impact}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5 bg-slate-900 border-slate-800 ring-0">
          <CardHeader>
            <CardTitle className="text-white">Key Risks</CardTitle>
            <CardDescription className="text-slate-400">
              Flags computed directly from your projection horizon.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {activeResult.keyRisks.length === 0 ? (
              <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-300">
                No threshold breaches or urgent burn risks detected in this {snapshot.months ?? 18}-month window.
              </div>
            ) : (
              <ul className="space-y-2.5">
                {activeResult.keyRisks.map((risk, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 rounded-lg border border-red-500/25 bg-red-500/10 p-3 text-xs text-red-200 leading-relaxed"
                  >
                    <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                    <span>{risk}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Monthly Forecast Table */}
      <Card className="bg-slate-900 border-slate-800 ring-0">
        <CardHeader>
          <CardTitle className="text-white">Monthly Forecast Schedule</CardTitle>
          <CardDescription className="text-slate-400">
            Auditable row-by-row math: cash = previous_cash − (expenses − mrr).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 text-left font-medium">Month</th>
                  <th className="py-2.5 text-right font-medium">MRR</th>
                  <th className="py-2.5 text-right font-medium">Expenses</th>
                  <th className="py-2.5 text-right font-medium">Net Burn</th>
                  <th className="py-2.5 text-right font-medium">Ending Cash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 font-mono text-xs">
                {activeResult.forecast.map((m) => {
                  const belowAlert = m.cash < settings.lowCashThreshold;
                  return (
                    <tr
                      key={m.month}
                      className={
                        m.cash < 0
                          ? "bg-red-500/10 text-red-300"
                          : belowAlert
                            ? "bg-amber-500/5 text-amber-200"
                            : "text-slate-300"
                      }
                    >
                      <td className="py-2.5 font-sans text-slate-200">
                        M{m.month} <span className="text-slate-500 ml-1">{m.label}</span>
                      </td>
                      <td className="py-2.5 text-right">{fmtCurrency(m.mrr)}</td>
                      <td className="py-2.5 text-right">{fmtCurrency(m.expenses)}</td>
                      <td className={`py-2.5 text-right ${m.burn <= 0 ? "text-emerald-400" : ""}`}>
                        {m.burn <= 0 ? `+${fmtCurrency(Math.abs(m.burn))}` : fmtCurrency(m.burn)}
                      </td>
                      <td className="py-2.5 text-right font-semibold">{fmtCurrency(m.cash)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
