"use client";

import { useMemo, useState } from "react";
import { Download, Plus, Search, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useWorkspaceUser } from "@/components/WorkspaceContext";
import {
  DEFAULT_LEDGER,
  fmtCurrency,
  toCsv,
  type LedgerEntry,
  type LedgerEntryType,
} from "@/lib/finance";
import { useWorkspaceStore } from "@/hooks/useWorkspaceStore";

const TYPE_META: Record<LedgerEntryType, { label: string; sign: 1 | -1; badge: string }> = {
  mrr: { label: "MRR", sign: 1, badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  one_off_in: { label: "One-off In", sign: 1, badge: "bg-teal-500/15 text-teal-300 border-teal-500/30" },
  expense: { label: "Expense", sign: -1, badge: "bg-orange-500/15 text-orange-300 border-orange-500/30" },
  one_off_out: { label: "One-off Out", sign: -1, badge: "bg-red-500/15 text-red-300 border-red-500/30" },
};

export default function CashLedgerPage() {
  const user = useWorkspaceUser();
  const [entries, setEntries] = useWorkspaceStore<LedgerEntry[]>(user.uid, "ledger", DEFAULT_LEDGER);
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [formError, setFormError] = useState("");

  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    description: "",
    category: "Payroll",
    type: "expense" as LedgerEntryType,
    amount: "",
    source: "Mercury",
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (typeFilter !== "all" && e.type !== typeFilter) return false;
      if (!q) return true;
      return (
        e.description.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.source.toLowerCase().includes(q)
      );
    });
  }, [entries, typeFilter, search]);

  const totals = useMemo(() => {
    let inflows = 0;
    let outflows = 0;
    for (const e of filtered) {
      if (TYPE_META[e.type].sign === 1) inflows += e.amount;
      else outflows += e.amount;
    }
    return { inflows, outflows, net: inflows - outflows };
  }, [filtered]);

  function addEntry(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    const amount = Number(form.amount);
    if (!form.description.trim()) {
      setFormError("Description is required.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError("Amount must be a positive finite number.");
      return;
    }

    const created: LedgerEntry = {
      id: `led-${Date.now()}`,
      date: form.date,
      description: form.description.trim(),
      category: form.category.trim() || "General",
      type: form.type,
      amount,
      source: form.source.trim() || "Manual",
    };

    const next = [created, ...entries].sort((a, b) => b.date.localeCompare(a.date));
    setEntries(next);
    setForm((f) => ({ ...f, description: "", amount: "" }));
  }

  function removeEntry(id: string) {
    const next = entries.filter((e) => e.id !== id);
    setEntries(next);
  }

  function handleExportCsv() {
    const csv = toCsv(filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aliveledger-${user.company.toLowerCase().replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">Cash Ledger</h2>
          <p className="text-sm text-slate-400">
            Log MRR, recurring expenses, and one-off cash events. Filter and export to CSV.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={handleExportCsv}
          className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 gap-2"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {/* Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="bg-slate-900 border-slate-800 ring-0">
          <CardContent className="pt-1 space-y-1">
            <p className="text-xs text-slate-400">Total Inflows (Filtered)</p>
            <p className="text-2xl font-bold font-mono text-emerald-400">
              {fmtCurrency(totals.inflows)}
            </p>
          </CardContent>
        </Card>
        <Card className="bg-slate-900 border-slate-800 ring-0">
          <CardContent className="pt-1 space-y-1">
            <p className="text-xs text-slate-400">Total Outflows (Filtered)</p>
            <p className="text-2xl font-bold font-mono text-orange-300">
              {fmtCurrency(totals.outflows)}
            </p>
          </CardContent>
        </Card>
        <Card className="bg-slate-900 border-slate-800 ring-0">
          <CardContent className="pt-1 space-y-1">
            <p className="text-xs text-slate-400">Net Cash Flow</p>
            <p className={`text-2xl font-bold font-mono ${totals.net >= 0 ? "text-emerald-400" : "text-red-400"}`}>
              {totals.net >= 0 ? "+" : ""}
              {fmtCurrency(totals.net)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Add Entry Form */}
      <Card className="bg-slate-900 border-slate-800 ring-0">
        <CardHeader>
          <CardTitle className="text-white text-base">Log Cash Event</CardTitle>
          <CardDescription className="text-slate-400">
            Record revenue payouts, payroll runs, or one-off cash adjustments.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={addEntry} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <div className="space-y-1">
                <Label className="text-xs text-slate-300">Date</Label>
                <Input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                  className="bg-slate-950 border-slate-800 text-white"
                />
              </div>

              <div className="space-y-1 lg:col-span-2">
                <Label className="text-xs text-slate-300">Description</Label>
                <Input
                  placeholder="e.g. Stripe payout or AWS invoice"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="bg-slate-950 border-slate-800 text-white"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-slate-300">Type</Label>
                <select
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as LedgerEntryType }))}
                  className="flex h-10 w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  <option value="mrr">MRR</option>
                  <option value="one_off_in">One-off In</option>
                  <option value="expense">Expense</option>
                  <option value="one_off_out">One-off Out</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-slate-300">Category</Label>
                <Input
                  placeholder="Payroll"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="bg-slate-950 border-slate-800 text-white"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-slate-300">Amount ($)</Label>
                <Input
                  type="number"
                  step="any"
                  min="0.01"
                  placeholder="5000"
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                  className="bg-slate-950 border-slate-800 text-white font-mono"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Label className="text-xs text-slate-400">Source:</Label>
                <Input
                  placeholder="Mercury, Stripe, Gusto..."
                  value={form.source}
                  onChange={(e) => setForm((f) => ({ ...f, source: e.target.value }))}
                  className="h-9 w-48 bg-slate-950 border-slate-800 text-white text-xs"
                />
                {formError && <span className="text-xs text-red-400">{formError}</span>}
              </div>

              <Button type="submit" className="bg-emerald-500 text-slate-950 hover:bg-emerald-400 font-semibold gap-1.5">
                <Plus className="h-4 w-4" />
                Add Entry
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Filters & Table */}
      <Card className="bg-slate-900 border-slate-800 ring-0">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "all", label: "All" },
              { id: "mrr", label: "MRR" },
              { id: "one_off_in", label: "One-off In" },
              { id: "expense", label: "Expenses" },
              { id: "one_off_out", label: "One-off Out" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  typeFilter === tab.id
                    ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                    : "bg-slate-950 text-slate-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search description or source..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-9 bg-slate-950 border-slate-800 text-white text-xs"
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 text-left font-medium">Date</th>
                  <th className="py-2.5 text-left font-medium">Description</th>
                  <th className="py-2.5 text-left font-medium">Category</th>
                  <th className="py-2.5 text-left font-medium">Type</th>
                  <th className="py-2.5 text-left font-medium">Source</th>
                  <th className="py-2.5 text-right font-medium">Amount</th>
                  <th className="py-2.5 text-right font-medium w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                      No matching ledger entries.
                    </td>
                  </tr>
                ) : (
                  filtered.map((entry) => {
                    const meta = TYPE_META[entry.type];
                    return (
                      <tr key={entry.id} className="hover:bg-slate-800/30">
                        <td className="py-2.5 font-mono text-xs text-slate-400 whitespace-nowrap">
                          {entry.date}
                        </td>
                        <td className="py-2.5 text-slate-200">{entry.description}</td>
                        <td className="py-2.5 text-xs text-slate-400">{entry.category}</td>
                        <td className="py-2.5">
                          <Badge className={meta.badge}>{meta.label}</Badge>
                        </td>
                        <td className="py-2.5 text-xs text-slate-400">{entry.source}</td>
                        <td
                          className={`py-2.5 text-right font-mono text-xs font-semibold whitespace-nowrap ${
                            meta.sign === 1 ? "text-emerald-400" : "text-slate-200"
                          }`}
                        >
                          {meta.sign === 1 ? "+" : "−"}
                          {fmtCurrency(entry.amount)}
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => removeEntry(entry.id)}
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-800 hover:text-red-400"
                            aria-label={`Delete ${entry.description}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
