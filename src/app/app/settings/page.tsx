"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCircle2, Database, LogOut, RotateCcw, User } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWorkspaceUser } from "@/components/WorkspaceContext";
import {
  DEFAULT_SETTINGS,
  fmtCurrency,
  type StageOption,
  type WorkspaceSettings,
} from "@/lib/finance";
import { resetWorkspaceData } from "@/lib/storage";
import { clearWorkspaceCache, useWorkspaceStore } from "@/hooks/useWorkspaceStore";

export default function SettingsPage() {
  const user = useWorkspaceUser();
  const router = useRouter();
  const defaultSettings = useMemo<WorkspaceSettings>(
    () => ({
      ...DEFAULT_SETTINGS,
      companyName: user.company,
      stage: (user.stage as StageOption) || "Seed",
    }),
    [user.company, user.stage]
  );
  const [settings, setSettings] = useWorkspaceStore<WorkspaceSettings>(
    user.uid,
    "settings",
    defaultSettings
  );
  const [thresholdInput, setThresholdInput] = useState<string | null>(null);
  const [monthsInput, setMonthsInput] = useState<string | null>(null);
  const [companyInput, setCompanyInput] = useState<string | null>(null);
  const [stageInput, setStageInput] = useState<StageOption | null>(null);
  const [saved, setSaved] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [error, setError] = useState("");

  const effectiveThreshold = thresholdInput ?? String(settings.lowCashThreshold);
  const effectiveMonths = monthsInput ?? String(settings.defaultMonths);
  const effectiveCompany = companyInput ?? settings.companyName;
  const effectiveStage = stageInput ?? settings.stage;

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaved(false);
    const threshold = Number(effectiveThreshold);
    const defaultMonths = Number(effectiveMonths);

    if (!Number.isFinite(threshold) || threshold < 0) {
      setError("Low-cash threshold must be a non-negative number.");
      return;
    }
    if (!Number.isInteger(defaultMonths) || defaultMonths < 1 || defaultMonths > 60) {
      setError("Default projection horizon must be an integer between 1 and 60.");
      return;
    }

    const next: WorkspaceSettings = {
      ...settings,
      companyName: effectiveCompany.trim() || user.company,
      stage: effectiveStage,
      lowCashThreshold: threshold,
      defaultMonths,
    };
    setSettings(next);
    setThresholdInput(null);
    setMonthsInput(null);
    setCompanyInput(null);
    setStageInput(null);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  function handleReset() {
    resetWorkspaceData(user.uid);
    clearWorkspaceCache(user.uid);
    setThresholdInput(null);
    setMonthsInput(null);
    setCompanyInput(null);
    setStageInput(null);
    setResetDone(true);
    setTimeout(() => setResetDone(false), 3000);
  }

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/sign-in");
    router.refresh();
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-white">Alerts &amp; Workspace</h2>
        <p className="text-sm text-slate-400">
          Configure your low-cash warning threshold, company profile, and account session.
        </p>
      </div>

      {/* Low-cash alert & workspace settings */}
      <Card className="bg-slate-900 border-slate-800 ring-0">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2 text-base">
            <Bell className="h-4 w-4 text-amber-400" />
            Low-Cash Threshold Alert
          </CardTitle>
          <CardDescription className="text-slate-400">
            Dashboard and Scenario Lab flag any month where projected cash drops below this amount.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">Low-Cash Alert Threshold ($)</Label>
                <Input
                  type="number"
                  step="any"
                  min="0"
                  value={effectiveThreshold}
                  onChange={(e) => setThresholdInput(e.target.value)}
                  className="bg-slate-950 border-slate-800 text-white font-mono"
                />
                <p className="text-[11px] text-slate-500">
                  Current alert triggers below {fmtCurrency(Number(effectiveThreshold) || 0)}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">Default Forecast Horizon (months)</Label>
                <Input
                  type="number"
                  min="1"
                  max="60"
                  step="1"
                  value={effectiveMonths}
                  onChange={(e) => setMonthsInput(e.target.value)}
                  className="bg-slate-950 border-slate-800 text-white font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">Company Name</Label>
                <Input
                  value={effectiveCompany}
                  onChange={(e) => setCompanyInput(e.target.value)}
                  className="bg-slate-950 border-slate-800 text-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">Company Stage</Label>
                <select
                  value={effectiveStage}
                  onChange={(e) => setStageInput(e.target.value as StageOption)}
                  className="flex h-10 w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  <option value="Pre-Seed">Pre-Seed</option>
                  <option value="Seed">Seed</option>
                  <option value="Series A">Series A</option>
                  <option value="Bootstrapped">Bootstrapped</option>
                </select>
              </div>
            </div>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <div className="flex items-center gap-3 pt-1">
              <Button type="submit" className="bg-emerald-500 text-slate-950 hover:bg-emerald-400 font-semibold">
                Save Workspace Settings
              </Button>
              {saved && (
                <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Saved
                </span>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Account info */}
      <Card className="bg-slate-900 border-slate-800 ring-0">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2 text-base">
            <User className="h-4 w-4 text-emerald-400" />
            Account &amp; Session
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 text-sm">
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <p className="text-[11px] text-slate-500">Signed in as</p>
              <div className="flex items-center gap-2 mt-0.5">
                <p className="font-medium text-white">{user.name}</p>
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                    user.role === "admin"
                      ? "border-amber-500/35 bg-amber-500/12 text-amber-300"
                      : user.role === "member"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : "border-slate-600/60 bg-slate-800/80 text-slate-300"
                  }`}
                >
                  {user.role}
                </span>
              </div>
              <p className="text-xs text-slate-400">{user.email}</p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <p className="text-[11px] text-slate-500">Workspace ID</p>
              <p className="font-mono text-xs text-emerald-300 mt-1">{user.uid}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">HMAC-SHA256 HttpOnly Cookie</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={handleSignOut}
              className="border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800 gap-2"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              className="border-slate-800 bg-slate-950 text-slate-400 hover:text-red-300 hover:border-red-500/30 gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              Reset sample data
            </Button>
            {resetDone && (
              <span className="text-xs text-emerald-400">Workspace data reset to defaults.</span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Architecture / DB adapter note */}
      <Card className="bg-slate-900/60 border-slate-800 ring-0">
        <CardContent className="pt-1 flex items-start gap-3 text-xs text-slate-400 leading-relaxed">
          <Database className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-medium text-slate-200">Persistence &amp; Production Backend Path</p>
            <p>
              This deployment uses stateless HMAC-signed session cookies with an in-memory user map (seeded with the demo account) and per-user <code className="font-mono text-slate-300">localStorage</code> for snapshots, scenarios, ledger entries, and alert settings. For multi-device team sync, swap <code className="font-mono text-slate-300">src/lib/storage.ts</code> and the user store in <code className="font-mono text-slate-300">src/lib/auth.ts</code> to Postgres or the Spring Boot / Kotlin API in <code className="font-mono text-slate-300">backend/</code>.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
