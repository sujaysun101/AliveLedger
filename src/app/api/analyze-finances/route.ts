import { NextResponse } from "next/server";

function numeric(value: unknown) {
  if (typeof value === "number") return value;
  if (typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value.trim())) return Number(value);
  return NaN;
}

export async function POST(req: Request) {
  const input = await req.json().catch(() => null);
  const mrr = numeric(input?.mrr);
  const burn = numeric(input?.monthlyBurn);
  const opening = numeric(input?.cashOnHand);
  const growth = numeric(input?.growthRate);
  const hire = numeric(input?.additionalSpend ?? 0);
  if (![mrr, burn, opening, hire].every(n => n >= 0 && n <= 1e12) ||
      !(growth >= -100 && growth <= 100)) {
    return NextResponse.json({ error: "Enter nonnegative dollar amounts up to 1 trillion and growth between -100% and 100%." }, { status: 400 });
  }

  const spend = burn + hire;
  const netBurn = spend - mrr;
  const newARR = mrr * growth / 100 * 12;
  const runwayMonths = netBurn > 0 ? opening / netBurn : null;
  let cash = opening;
  let revenue = mrr;
  const forecast = Array.from({ length: 12 }, (_, index) => {
    cash = Math.round((cash + revenue - spend) * 100) / 100;
    const row = { month: index + 1, label: "Month " + (index + 1), mrr: revenue, burn: spend, cash };
    revenue = Math.round(revenue * (1 + growth / 100) * 100) / 100;
    return row;
  });
  const shortfall = forecast.find(row => row.cash < 0);
  const reserve = Math.max(0, ...forecast.map(row => -row.cash));
  const recommendations = [{
    category: "Costs",
    action: "Compare this plan with zero added spend.",
    impact: "Added annual cost $" + (hire * 12).toLocaleString("en-US", { maximumFractionDigits: 2 }),
    urgency: shortfall ? "immediate" : "planned",
  }];
  return NextResponse.json({
    runwayMonths, netBurn, burnMultiple: newARR > 0 && netBurn > 0 ? netBurn / newARR : null,
    defaultAlive: !shortfall && forecast[11].mrr >= spend,
    verdict: shortfall ? "First projected cash shortfall in month " + shortfall.month +
      ". Cover at least $" + Math.ceil(reserve).toLocaleString("en-US") + " over the year." :
      "Cash covers the next 12 months at the assumed growth rate.",
    forecast, recommendations,
    keyRisks: ["Assumes all revenue is collected monthly, expenses stay flat and growth starts in month two."],
  });
}
