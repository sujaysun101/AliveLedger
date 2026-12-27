"use client";

import { useState, useMemo } from "react";
import { Plus, Copy, Trash2, X, Database, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { CashCurveChart } from "@/components/CashCurveChart";
import { useWorkspaceUser } from "@/components/WorkspaceContext";
import {
  buildScenarioForecast,
  computeLowCashWarning,
  computeRunwayMonths,
  DEFAULT_SCENARIOS,
  DEFAULT_SETTINGS,
  findLowPoint,
  fmtCompact,
  validateScenarioInput,
  type HireEvent,
  type Scenario,
  type WorkspaceSettings,
} from "@/lib/finance";
import { useWorkspaceStore } from "@/hooks/useWorkspaceStore";

const COLORS = ["#10b981", "#38bdf8", "#a78bfa", "#f59e0b", "#f43f5e", "#2dd4bf"];

export default function ScenarioLabPage() {
  const user = useWorkspaceUser();
  const [scenarios, setScenarios] = useWorkspaceStore<Scenario[]>(user.uid, "scenarios", DEFAULT_SCENARIOS);
  const defaultSettings = useMemo<WorkspaceSettings>(
    () => ({ ...DEFAULT_SETTINGS, companyName: user.company }),
    [user.company]
  );
  const [settings] = useWorkspaceStore<WorkspaceSettings>(user.uid, "settings", defaultSettings);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const [form, setForm] = useState({
    name: "",
    description: "",
    assumptionSource: "",
    cashOnHand: "540000",
    mrr: "52000",
    monthlyBurn: "86000",
    revenueGrowth: "9",
    expenseGrowth: "1",
    months: "18",
  });
  const [hires, setHires] = useState<HireEvent[]>([]);
  const [newHire, setNewHire] = useState({ month: "3", role: "", monthlyCost: "12000" });

  const evaluated = useMemo(() => {
    return scenarios.map((s, idx) => {
      const forecast = buildScenarioForecast(s);
      const runway = computeRunwayMonths(forecast);
      const low = findLowPoint(forecast);
      const warning = computeLowCashWarning(forecast, settings.lowCashThreshold);
      const m12 = forecast[Math.min(11, forecast.length - 1)]?.cash ?? s.inputs.cashOnHand;
      const defaultAlive = forecast.every((r) => r.cash >= 0) && forecast.some((r) => r.burn <= 0);
      return {
        scenario: s,
        color: COLORS[idx % COLORS.length],
        forecast,
        runway,
        low,
        warning,
        m12,
        defaultAlive,
        netBurn: s.inputs.monthlyBurn - s.inputs.mrr,
      };
    });
  }, [scenarios, settings.lowCashThreshold]);

  function openNew() {
    setEditingId(null);
    setErrors([]);
    setForm({
      name: "",
      description: "",
      assumptionSource: "Founder manual estimate",
      cashOnHand: "540000",
      mrr: "52000",
      monthlyBurn: "86000",
      revenueGrowth: "10",
      expenseGrowth: "1",
      months: String(settings.defaultMonths),
    });
    setHires([]);
    setModalOpen(true);
  }

  function openEdit(s: Scenario) {
    setEditingId(s.id);
    setErrors([]);
    setForm({
      name: s.name,
      description: s.description,
      assumptionSource: s.assumptionSource,
      cashOnHand: String(s.inputs.cashOnHand),
      mrr: String(s.inputs.mrr),
      monthlyBurn: String(s.inputs.monthlyBurn),
      revenueGrowth: String(s.inputs.revenueGrowth),
      expenseGrowth: String(s.inputs.expenseGrowth),
      months: String(s.inputs.months),
    });
    setHires(s.inputs.hires);
    setModalOpen(true);
  }

  function addHireRow() {
    const m = Number(newHire.month);
    const cost = Number(newHire.monthlyCost);
    if (!newHire.role.trim() || !Number.isInteger(m) || m < 1 || !Number.isFinite(cost) || cost < 0) {
      return;
    }
    setHires((prev) => [...prev, { month: m, role: newHire.role.trim(), monthlyCost: cost }]);
    setNewHire({ month: String(Math.min(m + 2, Number(form.months) || 18)), role: "", monthlyCost: "12000" });
  }

  function saveScenarioForm(e: React.FormEvent) {
    e.preventDefault();
    const candidateInputs: Scenario["inputs"] = {
      cashOnHand: Number(form.cashOnHand),
      mrr: Number(form.mrr),
      monthlyBurn: Number(form.monthlyBurn),
      revenueGrowth: Number(form.revenueGrowth),
      expenseGrowth: Number(form.expenseGrowth),
      months: Number(form.months),
      hires,
    };

    const validationErrors = validateScenarioInput(candidateInputs);
    if (!form.name.trim()) validationErrors.unshift("Scenario name is required.");
    if (!form.assumptionSource.trim()) validationErrors.unshift("Assumption provenance / source is required.");
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    let next: Scenario[];
    if (editingId) {
      next = scenarios.map((s) =>
        s.id === editingId
          ? {
              ...s,
              name: form.name.trim(),
              description: form.description.trim(),
              assumptionSource: form.assumptionSource.trim(),
              updatedAt: today,
              inputs: candidateInputs,
            }
          : s
      );
    } else {
      const created: Scenario = {
        id: `scen-${Date.now()}`,
        name: form.name.trim(),
        description: form.description.trim(),
        assumptionSource: form.assumptionSource.trim(),
        updatedAt: today,
        inputs: candidateInputs,
      };
      next = [...scenarios, created];
    }

    setScenarios(next);
    setModalOpen(false);
  }

  function duplicateScenario(s: Scenario) {
    const copy: Scenario = {
      ...s,
      id: `scen-${Date.now()}`,
      name: `${s.name} (Copy)`,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    const next = [...scenarios, copy];
    setScenarios(next);
  }

  function deleteScenario(id: string) {
    if (scenarios.length <= 1) return;
    const next = scenarios.filter((s) => s.id !== id);
    setScenarios(next);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">Scenario Lab</h2>
          <p className="text-sm text-slate-400">
            Compare hiring plans, burn cuts, and revenue trajectories with assumption provenance.
          </p>
        </div>
        <Button
          type="button"
          onClick={openNew}
          className="bg-emerald-500 text-slate-950 hover:bg-emerald-400 font-semibold gap-2"
        >
          <Plus className="h-4 w-4" />
          New Scenario
        </Button>
      </div>

      {/* Multi-line comparison chart */}
      <Card className="bg-slate-900 border-slate-800 ring-0">
        <CardHeader>
          <CardTitle className="text-white">Cash Curve Comparison</CardTitle>
          <CardDescription className="text-slate-400">
            Overlay of all active scenarios against your {fmtCompact(settings.lowCashThreshold)} alert threshold.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CashCurveChart
            series={evaluated.map((e) => ({
              id: e.scenario.id,
              name: e.scenario.name,
              color: e.color,
              rows: e.forecast,
            }))}
            threshold={settings.lowCashThreshold}
            showArea={false}
            height={300}
          />
        </CardContent>
      </Card>

      {/* Side-by-side comparison table */}
      <Card className="bg-slate-900 border-slate-800 ring-0">
        <CardHeader>
          <CardTitle className="text-white">Side-by-Side Comparison</CardTitle>
          <CardDescription className="text-slate-400">
            Every assumption source is tracked alongside its deterministic outcome.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 text-left font-medium">Scenario</th>
                  <th className="py-2.5 text-right font-medium">Runway</th>
                  <th className="py-2.5 text-right font-medium">Start Net Burn</th>
                  <th className="py-2.5 text-right font-medium">Cash Low Point</th>
                  <th className="py-2.5 text-right font-medium">Cash @ M12</th>
                  <th className="py-2.5 text-center font-medium">Status</th>
                  <th className="py-2.5 text-left font-medium pl-4">Provenance</th>
                  <th className="py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {evaluated.map((item) => (
                  <tr key={item.scenario.id} className="hover:bg-slate-800/30">
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                        <div>
                          <p className="font-medium text-white">{item.scenario.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {item.scenario.inputs.revenueGrowth}% rev · {item.scenario.inputs.hires.length} hires
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-right font-mono text-slate-200">{item.runway} mo</td>
                    <td className="py-3 text-right font-mono text-slate-300">{fmtCompact(item.netBurn)}</td>
                    <td className="py-3 text-right font-mono">
                      <span className={item.warning?.breached ? "text-amber-400" : "text-slate-300"}>
                        {item.low ? `${fmtCompact(item.low.cash)} (M${item.low.month})` : "—"}
                      </span>
                    </td>
                    <td className="py-3 text-right font-mono text-slate-200">{fmtCompact(item.m12)}</td>
                    <td className="py-3 text-center">
                      <Badge
                        className={
                          item.defaultAlive
                            ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                            : "bg-red-500/15 text-red-300 border-red-500/30"
                        }
                      >
                        {item.defaultAlive ? "Alive" : "Raises"}
                      </Badge>
                    </td>
                    <td className="py-3 pl-4 text-xs text-slate-400 max-w-[200px] truncate">
                      {item.scenario.assumptionSource}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(item.scenario)}
                          className="rounded px-2 py-1 text-xs text-slate-300 hover:bg-slate-800 hover:text-white"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateScenario(item.scenario)}
                          title="Duplicate"
                          className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteScenario(item.scenario.id)}
                          disabled={scenarios.length <= 1}
                          title="Delete"
                          className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-red-300 disabled:opacity-30"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Scenario Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {evaluated.map((item) => (
          <Card key={item.scenario.id} className="bg-slate-900 border-slate-800 ring-0">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <CardTitle className="text-white text-sm">{item.scenario.name}</CardTitle>
                </div>
                <span className="text-[10px] font-mono text-slate-500">{item.scenario.updatedAt}</span>
              </div>
              <CardDescription className="text-xs text-slate-400">
                {item.scenario.description || "No description provided."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-2.5 space-y-1">
                <p className="text-[10px] uppercase tracking-wider text-slate-500">Assumption Source</p>
                <p className="text-slate-300">{item.scenario.assumptionSource}</p>
              </div>
              {item.scenario.inputs.hires.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 flex items-center gap-1">
                    <Users className="h-3 w-3" /> Hiring Plan
                  </p>
                  {item.scenario.inputs.hires.map((h, i) => (
                    <div key={i} className="flex items-center justify-between text-slate-300">
                      <span>M{h.month} · {h.role}</span>
                      <span className="font-mono text-slate-400">+{fmtCompact(h.monthlyCost)}/mo</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Persistence note */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 flex items-start gap-3 text-xs text-slate-400">
        <Database className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
        <p>
          Scenarios persist locally in <code className="font-mono text-slate-300">localStorage</code> keyed to your user ID so this workspace works immediately on Vercel without an external database. To connect Postgres or the Kotlin Spring Boot service in <code className="font-mono text-slate-300">backend/</code>, swap the adapter functions in <code className="font-mono text-slate-300">src/lib/storage.ts</code>.
        </p>
      </div>

      {/* Create / Edit Scenario Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">
                {editingId ? "Edit Scenario" : "Create Scenario"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={saveScenarioForm} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs text-slate-300">Scenario Name</Label>
                  <Input
                    required
                    placeholder="e.g. Series A Bridge"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    className="bg-slate-950 border-slate-800 text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-slate-300">Assumption Source (Provenance)</Label>
                  <Input
                    required
                    placeholder="e.g. Mercury Dec export + hiring plan v2"
                    value={form.assumptionSource}
                    onChange={(e) => setForm((f) => ({ ...f, assumptionSource: e.target.value }))}
                    className="bg-slate-950 border-slate-800 text-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">Description</Label>
                <Input
                  placeholder="Short note explaining the tradeoffs"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="bg-slate-950 border-slate-800 text-white"
                />
              </div>

              <div className="grid gap-3 grid-cols-2 sm:grid-cols-3">
                {[
                  { key: "cashOnHand", label: "Cash ($)" },
                  { key: "mrr", label: "Starting MRR ($)" },
                  { key: "monthlyBurn", label: "Monthly Expenses ($)" },
                  { key: "revenueGrowth", label: "Rev Growth (% MoM)" },
                  { key: "expenseGrowth", label: "Exp Growth (% MoM)" },
                  { key: "months", label: "Horizon (mo)" },
                ].map(({ key, label }) => (
                  <div key={key} className="space-y-1.5">
                    <Label className="text-xs text-slate-300">{label}</Label>
                    <Input
                      type="number"
                      step="any"
                      value={form[key as keyof typeof form]}
                      onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                      className="bg-slate-950 border-slate-800 text-white font-mono"
                    />
                  </div>
                ))}
              </div>

              {/* Hiring plan */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
                <p className="text-xs font-semibold text-slate-200">Planned Hires (Optional)</p>
                {hires.length > 0 && (
                  <div className="space-y-1.5">
                    {hires.map((h, i) => (
                      <div key={i} className="flex items-center justify-between text-xs bg-slate-900 rounded-md px-3 py-1.5">
                        <span className="text-slate-200">
                          Month {h.month} · {h.role}
                        </span>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-emerald-400">+{fmtCompact(h.monthlyCost)}/mo</span>
                          <button
                            type="button"
                            onClick={() => setHires((prev) => prev.filter((_, idx) => idx !== i))}
                            className="text-slate-500 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid gap-2 grid-cols-12 items-end">
                  <div className="col-span-3 space-y-1">
                    <Label className="text-[11px] text-slate-400">Month</Label>
                    <Input
                      type="number"
                      min={1}
                      value={newHire.month}
                      onChange={(e) => setNewHire((h) => ({ ...h, month: e.target.value }))}
                      className="bg-slate-900 border-slate-800 text-white h-9 font-mono"
                    />
                  </div>
                  <div className="col-span-5 space-y-1">
                    <Label className="text-[11px] text-slate-400">Role</Label>
                    <Input
                      placeholder="Senior Engineer"
                      value={newHire.role}
                      onChange={(e) => setNewHire((h) => ({ ...h, role: e.target.value }))}
                      className="bg-slate-900 border-slate-800 text-white h-9"
                    />
                  </div>
                  <div className="col-span-3 space-y-1">
                    <Label className="text-[11px] text-slate-400">$/mo</Label>
                    <Input
                      type="number"
                      min={0}
                      value={newHire.monthlyCost}
                      onChange={(e) => setNewHire((h) => ({ ...h, monthlyCost: e.target.value }))}
                      className="bg-slate-900 border-slate-800 text-white h-9 font-mono"
                    />
                  </div>
                  <div className="col-span-1">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addHireRow}
                      className="h-9 w-full p-0 border-slate-700 bg-slate-800 text-white hover:bg-slate-700"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              {errors.length > 0 && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 space-y-1 text-xs text-red-300">
                  {errors.map((err, i) => (
                    <p key={i}>• {err}</p>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setModalOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  Cancel
                </Button>
                <Button type="submit" className="bg-emerald-500 text-slate-950 hover:bg-emerald-400 font-semibold">
                  {editingId ? "Save Changes" : "Create Scenario"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
