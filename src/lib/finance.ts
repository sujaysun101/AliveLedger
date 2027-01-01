// Deterministic runway and cash flow engine mirroring tools/runway.py.
// Pure functions with strict validation — no model calls required to audit the math.

export type StageOption = "Pre-Seed" | "Seed" | "Series A" | "Bootstrapped";

export interface HireEvent {
  month: number; // 1..months
  role: string;
  monthlyCost: number;
}

export interface SnapshotInputs {
  mrr: number;
  monthlyBurn: number;
  additionalSpend?: number;
  cashOnHand: number;
  growthRate: number; // percent, e.g. 8 means 8% MoM
  expenseGrowth?: number; // percent, e.g. 0 means 0% MoM
  teamSize: number;
  stage: StageOption | string;
  months?: number; // 1..60, default 18
}

export interface ForecastMonth {
  month: number;
  label: string;
  mrr: number;
  expenses: number;
  burn: number; // net burn = expenses - mrr
  cash: number;
}

export interface LowCashWarning {
  month: number;
  label: string;
  cash: number;
  threshold: number;
  breached: boolean;
  shortfall: number;
}

export interface Recommendation {
  category: "Revenue" | "Costs" | "Fundraising" | "Hiring";
  action: string;
  impact: string;
  urgency: "immediate" | "soon" | "planned";
}

export interface AnalysisResult {
  runwayMonths: number;
  burnMultiple: number;
  netBurn: number;
  defaultAlive: boolean;
  verdict: string;
  recommendations: Recommendation[];
  forecast: ForecastMonth[];
  keyRisks: string[];
  lowPoint: ForecastMonth | null;
  lowCashWarning: LowCashWarning | null;
  source: "deterministic" | "ai";
}

export interface Scenario {
  id: string;
  name: string;
  description: string;
  assumptionSource: string; // provenance label, e.g. "Q4 bank export + hiring plan v2"
  updatedAt: string;
  inputs: {
    cashOnHand: number;
    mrr: number;
    monthlyBurn: number;
    revenueGrowth: number; // % MoM
    expenseGrowth: number; // % MoM
    months: number;
    hires: HireEvent[];
  };
}

export type LedgerEntryType = "mrr" | "expense" | "one_off_in" | "one_off_out";

export interface LedgerEntry {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  category: string;
  type: LedgerEntryType;
  amount: number; // positive number
  source: string;
}

export interface WorkspaceSettings {
  companyName: string;
  stage: StageOption;
  lowCashThreshold: number;
  defaultMonths: number;
  alertEmailEnabled: boolean;
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function monthLabel(offsetMonths: number): string {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offsetMonths);
  return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
}

export function fmtCurrency(n: number): string {
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  return `${sign}$${abs.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

export function fmtCompact(n: number): string {
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  return `${sign}$${Math.round(abs)}`;
}

function isFiniteNum(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

export function validateSnapshotInputs(raw: {
  mrr: string | number;
  monthlyBurn: string | number;
  additionalSpend?: string | number;
  cashOnHand: string | number;
  growthRate: string | number;
  expenseGrowth?: string | number;
  teamSize: string | number;
  stage: string;
  months?: string | number;
}): { valid: true; data: SnapshotInputs } | { valid: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  const parse = (v: string | number | undefined, fallback?: number): number => {
    if (v === undefined || v === "") return fallback ?? NaN;
    if (typeof v === "string" && !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v.trim())) return NaN;
    return Number(v);
  };

  const mrr = parse(raw.mrr);
  const monthlyBurn = parse(raw.monthlyBurn);
  const additionalSpend = parse(raw.additionalSpend, 0);
  const cashOnHand = parse(raw.cashOnHand);
  const growthRate = parse(raw.growthRate);
  const expenseGrowth = parse(raw.expenseGrowth, 0);
  const teamSize = parse(raw.teamSize);
  const months = parse(raw.months, 18);

  if (!isFiniteNum(mrr) || mrr < 0) errors.mrr = "MRR must be a non-negative finite number.";
  if (!isFiniteNum(monthlyBurn) || monthlyBurn < 0) errors.monthlyBurn = "Monthly burn must be a non-negative finite number.";
  if (!isFiniteNum(cashOnHand) || cashOnHand < 0) errors.cashOnHand = "Cash on hand must be a non-negative finite number.";
  if (!isFiniteNum(additionalSpend) || additionalSpend < 0) errors.additionalSpend = "Added spend must be non-negative.";
  for (const [field, amount] of Object.entries({ mrr, cashOnHand, monthlyBurn, additionalSpend })) {
    if (amount > 1e12) errors[field] = "Enter an amount up to $1 trillion.";
  }
  if (!isFiniteNum(growthRate) || growthRate < -100 || growthRate > 500) errors.growthRate = "MoM growth must be between -100% and 500%.";
  if (!isFiniteNum(expenseGrowth) || expenseGrowth < -100 || expenseGrowth > 500) errors.expenseGrowth = "Expense growth must be between -100% and 500%.";
  if (!isFiniteNum(teamSize) || !Number.isInteger(teamSize) || teamSize < 0) errors.teamSize = "Team size must be a whole number >= 0.";
  if (!isFiniteNum(months) || !Number.isInteger(months) || months < 1 || months > 60) errors.months = "Projection horizon must be 1 to 60 months.";
  if (!raw.stage?.trim()) errors.stage = "Stage is required.";

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      mrr,
      monthlyBurn,
      additionalSpend,
      cashOnHand,
      growthRate,
      expenseGrowth,
      teamSize,
      stage: raw.stage.trim(),
      months,
    },
  };
}

export function validateScenarioInput(s: Scenario["inputs"]): string[] {
  const errors: string[] = [];
  if (!isFiniteNum(s.cashOnHand) || s.cashOnHand < 0) errors.push("Cash on hand must be a non-negative finite number.");
  if (!isFiniteNum(s.mrr) || s.mrr < 0) errors.push("Starting MRR must be a non-negative finite number.");
  if (!isFiniteNum(s.monthlyBurn) || s.monthlyBurn < 0) errors.push("Monthly expenses must be a non-negative finite number.");
  if (!isFiniteNum(s.revenueGrowth) || s.revenueGrowth < -100 || s.revenueGrowth > 500) errors.push("Revenue growth must be between -100% and 500%.");
  if (!isFiniteNum(s.expenseGrowth) || s.expenseGrowth < -100 || s.expenseGrowth > 500) errors.push("Expense growth must be between -100% and 500%.");
  if (!Number.isInteger(s.months) || s.months < 1 || s.months > 60) errors.push("Horizon must be an integer between 1 and 60 months.");

  for (const h of s.hires) {
    if (!Number.isInteger(h.month) || h.month < 1 || h.month > s.months) {
      errors.push(`Hire "${h.role || "Unnamed"}" month must be within 1..${s.months}.`);
    }
    if (!isFiniteNum(h.monthlyCost) || h.monthlyCost < 0) {
      errors.push(`Hire "${h.role || "Unnamed"}" monthly cost must be non-negative.`);
    }
  }
  return errors;
}

export function projectRunway(params: {
  cash: number;
  revenue: number;
  expenses: number;
  months?: number;
  revenueGrowth?: number; // decimal e.g. 0.08
  expenseGrowth?: number; // decimal e.g. 0.02
  hires?: Record<number, number>;
}): ForecastMonth[] {
  const months = params.months ?? 18;
  const revGrowth = params.revenueGrowth ?? 0;
  const expGrowth = params.expenseGrowth ?? 0;
  const hires = params.hires ?? {};

  let cash = params.cash;
  let revenue = params.revenue;
  let expenses = params.expenses;
  const out: ForecastMonth[] = [];

  for (let m = 1; m <= months; m++) {
    if (m > 1) {
      revenue *= 1 + revGrowth;
      expenses *= 1 + expGrowth;
    }
    expenses += hires[m] ?? 0;
    const burn = expenses - revenue;
    cash -= burn;
    out.push({
      month: m,
      label: monthLabel(m - 1),
      mrr: Math.round(revenue * 100) / 100,
      expenses: Math.round(expenses * 100) / 100,
      burn: Math.round(burn * 100) / 100,
      cash: Math.round(cash * 100) / 100,
    });
    if (cash < 0) {
      break;
    }
  }
  return out;
}

export function isDefaultAlive(rows: ForecastMonth[]): boolean {
  return rows.length > 0 && rows[rows.length - 1].burn <= 0 && rows.every((row) => row.cash >= 0);
}

export function computeRunwayMonths(rows: ForecastMonth[]): number {
  for (const r of rows) {
    if (r.cash < 0) return r.month - 1;
  }
  return rows.length;
}

export function findLowPoint(rows: ForecastMonth[]): ForecastMonth | null {
  if (rows.length === 0) return null;
  let min = rows[0];
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].cash < min.cash) min = rows[i];
  }
  return min;
}

export function computeLowCashWarning(rows: ForecastMonth[], threshold = 0): LowCashWarning | null {
  const lowest = findLowPoint(rows);
  if (!lowest || lowest.cash >= threshold) return null;
  return {
    month: lowest.month,
    label: lowest.label,
    cash: lowest.cash,
    threshold,
    breached: true,
    shortfall: Math.round((threshold - lowest.cash) * 100) / 100,
  };
}

export function computeBurnMultiple(netBurn: number, mrr: number, growthRatePct: number): number {
  if (netBurn <= 0) return 0;
  const netNewArr = mrr * (growthRatePct / 100) * 12;
  if (netNewArr <= 0) return 9.9;
  return Math.round((netBurn * 12 / netNewArr) * 10) / 10;
}

export function buildScenarioForecast(scenario: Scenario): ForecastMonth[] {
  const hireMap: Record<number, number> = {};
  for (const h of scenario.inputs.hires) {
    hireMap[h.month] = (hireMap[h.month] ?? 0) + h.monthlyCost;
  }
  return projectRunway({
    cash: scenario.inputs.cashOnHand,
    revenue: scenario.inputs.mrr,
    expenses: scenario.inputs.monthlyBurn,
    months: scenario.inputs.months,
    revenueGrowth: scenario.inputs.revenueGrowth / 100,
    expenseGrowth: scenario.inputs.expenseGrowth / 100,
    hires: hireMap,
  });
}

export function buildDeterministicAnalysis(
  inputs: SnapshotInputs,
  lowCashThreshold = 150000
): AnalysisResult {
  const horizon = inputs.months ?? 18;
  const expenses = inputs.monthlyBurn + (inputs.additionalSpend ?? 0);
  const forecast = projectRunway({
    cash: inputs.cashOnHand,
    revenue: inputs.mrr,
    expenses,
    months: horizon,
    revenueGrowth: inputs.growthRate / 100,
    expenseGrowth: (inputs.expenseGrowth ?? 0) / 100,
  });

  const netBurn = Math.round(expenses - inputs.mrr);
  const runwayMonths = computeRunwayMonths(forecast);
  const lowPoint = findLowPoint(forecast);
  const lowCashWarning = computeLowCashWarning(forecast, lowCashThreshold);
  const burnMultiple = computeBurnMultiple(netBurn, inputs.mrr, inputs.growthRate);

  const reachesBreakeven = forecast.some((r) => r.burn <= 0);
  const defaultAlive = isDefaultAlive(forecast);

  let verdict: string;
  if (netBurn <= 0 && !defaultAlive) {
    verdict = runwayMonths === forecast.length
      ? `Expenses overtake revenue within ${horizon} months. Cash covers the projection, but the business ends it burning cash.`
      : `Expenses overtake revenue and cash falls below zero in month ${forecast.length}.`;
  } else if (netBurn <= 0) {
    verdict = `Revenue covers expenses through the ${horizon}-month projection.`;
  } else if (defaultAlive) {
    verdict = `On current ${inputs.growthRate}% MoM growth, revenue catches expenses before cash runs out — default alive over ${horizon} months.`;
  } else if (runwayMonths < 9) {
    verdict = `Urgent runway pressure: ${runwayMonths} months left at ${fmtCompact(netBurn)}/mo net burn. Cut costs or start fundraising immediately.`;
  } else if (runwayMonths < 15) {
    verdict = `Moderate buffer (${runwayMonths} months) but not yet default alive. Use the next 2 quarters to push burn multiple below 1.5x.`;
  } else {
    verdict = `Healthy ${runwayMonths}-month horizon, though expenses still outpace MRR by ${fmtCompact(netBurn)}/mo. Protect cash low points before scaling headcount.`;
  }

  const recommendations: Recommendation[] = [];
  if (runwayMonths < 12) {
    recommendations.push({
      category: "Fundraising",
      action: "Review funding options and spending before cash runs out.",
      impact: "Avoids raising from a distressed position below 6 months of runway.",
      urgency: runwayMonths < 9 ? "immediate" : "soon",
    });
  }
  if (burnMultiple > 2.0 && netBurn > 0) {
    recommendations.push({
      category: "Costs",
      action: "Audit non-payroll SaaS, cloud, and agency spend to trim gross burn by 10-15%.",
      impact: `Extends runway by roughly ${Math.max(1, Math.round(runwayMonths * 0.14))} months at current revenue.`,
      urgency: runwayMonths < 12 ? "immediate" : "soon",
    });
  }
  if (inputs.growthRate < 8) {
    recommendations.push({
      category: "Revenue",
      action: "Prioritize expansion and annual prepay contracts with top existing customers.",
      impact: "Pulls cash forward immediately and improves net burn without extra headcount.",
      urgency: "soon",
    });
  }
  if (inputs.teamSize > 0 && netBurn > 0) {
    const burnPerHead = Math.round(expenses / inputs.teamSize);
    recommendations.push({
      category: "Hiring",
      action: `Gate new hires against revenue milestones (current gross burn is ${fmtCompact(burnPerHead)}/head/mo).`,
      impact: "Prevents premature step-changes in fixed monthly burn.",
      urgency: "planned",
    });
  }
  if (recommendations.length === 0) {
    recommendations.push({
      category: "Revenue",
      action: "Maintain capital efficiency while testing higher-velocity acquisition channels.",
      impact: "Preserves optionality without compressing your cash buffer.",
      urgency: "planned",
    });
  }

  const keyRisks: string[] = [];
  if (lowCashWarning?.breached) {
    keyRisks.push(
      `Projected cash breaches your ${fmtCompact(lowCashThreshold)} alert threshold in ${lowCashWarning.label} (Month ${lowCashWarning.month}), ending at ${fmtCompact(lowCashWarning.cash)}.`
    );
  }
  if (netBurn > 0 && runwayMonths < 12) {
    keyRisks.push(`Sub-12-month runway (${runwayMonths} mo) leaves limited buffer for a 6-9 month fundraising cycle.`);
  }
  if (burnMultiple > 2.5 && netBurn > 0) {
    keyRisks.push(`Elevated burn multiple (${burnMultiple.toFixed(1)}x) signals spending ahead of validated revenue growth.`);
  }
  if (inputs.growthRate < 5 && !reachesBreakeven) {
    keyRisks.push(`Slow MoM growth (${inputs.growthRate}%) prevents reaching breakeven within the ${horizon}-month model.`);
  }

  return {
    runwayMonths,
    burnMultiple,
    netBurn,
    defaultAlive,
    verdict,
    recommendations,
    forecast,
    keyRisks,
    lowPoint,
    lowCashWarning,
    source: "deterministic",
  };
}

export function toCsv(entries: LedgerEntry[]): string {
  const esc = (s: string) => `"${s.replaceAll('"', '""')}"`;
  const header = ["Date", "Description", "Category", "Type", "Amount", "Source"].join(",");
  const rows = entries.map((e) =>
    [
      esc(e.date),
      esc(e.description),
      esc(e.category),
      esc(e.type),
      e.amount.toFixed(2),
      esc(e.source),
    ].join(",")
  );
  return [header, ...rows].join("\n");
}

export const DEFAULT_SNAPSHOT: SnapshotInputs = {
  mrr: 52000,
  monthlyBurn: 86000,
  cashOnHand: 540000,
  growthRate: 9,
  expenseGrowth: 1,
  teamSize: 8,
  stage: "Seed",
  months: 18,
};

export const DEFAULT_SETTINGS: WorkspaceSettings = {
  companyName: "Acme Labs",
  stage: "Seed",
  lowCashThreshold: 200000,
  defaultMonths: 18,
  alertEmailEnabled: true,
};

export const DEFAULT_SCENARIOS: Scenario[] = [
  {
    id: "scen-base",
    name: "Base Case",
    description: "Current bank balance and steady 9% MoM revenue growth with minimal spend drift.",
    assumptionSource: "Live Snapshot (validated inputs)",
    updatedAt: "2026-12-27",
    inputs: {
      cashOnHand: 540000,
      mrr: 52000,
      monthlyBurn: 86000,
      revenueGrowth: 9,
      expenseGrowth: 1,
      months: 18,
      hires: [],
    },
  },
  {
    id: "scen-lean",
    name: "Lean Survival",
    description: "Trim 15% discretionary spend and hold flat headcount to maximize default-alive odds.",
    assumptionSource: "Vendor audit + SaaS cuts",
    updatedAt: "2026-12-27",
    inputs: {
      cashOnHand: 540000,
      mrr: 52000,
      monthlyBurn: 73000,
      revenueGrowth: 6,
      expenseGrowth: 0,
      months: 18,
      hires: [],
    },
  },
  {
    id: "scen-growth",
    name: "Seed Growth Hire",
    description: "Add a Senior Engineer (M3) and AE (M6) assuming accelerated 13% MoM growth.",
    assumptionSource: "Q1 hiring plan v2",
    updatedAt: "2026-12-27",
    inputs: {
      cashOnHand: 540000,
      mrr: 52000,
      monthlyBurn: 86000,
      revenueGrowth: 13,
      expenseGrowth: 1.5,
      months: 18,
      hires: [
        { month: 3, role: "Senior Engineer", monthlyCost: 14500 },
        { month: 6, role: "Account Executive", monthlyCost: 11000 },
      ],
    },
  },
];

export const DEFAULT_LEDGER: LedgerEntry[] = [
  { id: "led-1", date: "2026-12-20", description: "Stripe subscription payouts", category: "MRR", type: "mrr", amount: 52000, source: "Stripe" },
  { id: "led-2", date: "2026-12-15", description: "Gusto payroll & benefits", category: "Payroll", type: "expense", amount: 64200, source: "Gusto" },
  { id: "led-3", date: "2026-12-12", description: "AWS & Vercel infrastructure", category: "Cloud", type: "expense", amount: 8400, source: "Mercury" },
  { id: "led-4", date: "2026-12-10", description: "Annual prepay — Northstar Co.", category: "Expansion", type: "one_off_in", amount: 24000, source: "Stripe" },
  { id: "led-5", date: "2026-12-08", description: "SaaS & analytics tools", category: "Software", type: "expense", amount: 4800, source: "Ramp" },
  { id: "led-6", date: "2026-12-05", description: "Legal & Delaware franchise tax", category: "G&A", type: "one_off_out", amount: 6200, source: "Mercury" },
  { id: "led-7", date: "2026-12-01", description: "Paid acquisition experiments", category: "Marketing", type: "expense", amount: 8600, source: "Ramp" },
];
