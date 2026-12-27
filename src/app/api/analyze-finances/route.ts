import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import {
  buildDeterministicAnalysis,
  validateSnapshotInputs,
  type AnalysisResult,
  type Recommendation,
} from "@/lib/finance";

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.values(body).some(value => typeof value !== "number" && typeof value !== "string")) {
    return NextResponse.json({ error: "Expected numeric or text fields." }, { status: 400 });
  }
  const validation = validateSnapshotInputs({
    mrr: String(body.mrr ?? ""),
    monthlyBurn: String(body.monthlyBurn ?? ""),
    additionalSpend: String(body.additionalSpend ?? 0),
    cashOnHand: String(body.cashOnHand ?? ""),
    growthRate: String(body.growthRate ?? ""),
    expenseGrowth: body.expenseGrowth !== undefined ? String(body.expenseGrowth) : "0",
    teamSize: String(body.teamSize ?? "0"),
    stage: String(body.stage ?? "Seed"),
    months: body.months !== undefined ? String(body.months) : "18",
  });

  if (!validation.valid) {
    return NextResponse.json(
      { error: "Validation failed", details: validation.errors },
      { status: 400 }
    );
  }

  const thresholdRaw = Number(body.lowCashThreshold ?? 200000);
  const threshold = Number.isFinite(thresholdRaw) && thresholdRaw >= 0 ? thresholdRaw : 200000;

  // Always compute the deterministic projection first so founders can audit the math.
  const deterministic = buildDeterministicAnalysis(validation.data, threshold);

  // If no Anthropic API key is configured, return the deterministic result cleanly.
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(deterministic);
  }

  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: 20000, maxRetries: 0 });
    const message = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1500,
      messages: [
        {
          role: "user",
          content: `You are a concise startup CFO reviewing a deterministic financial snapshot.

MRR: $${validation.data.mrr}
Monthly Expenses Including Added Spend: $${validation.data.monthlyBurn + (validation.data.additionalSpend ?? 0)}
Cash on Hand: $${validation.data.cashOnHand}
MoM Growth Rate: ${validation.data.growthRate}%
Team Size: ${validation.data.teamSize}
Stage: ${validation.data.stage}
Computed Runway: ${deterministic.runwayMonths} months
Computed Net Burn: $${deterministic.netBurn}
Computed Burn Multiple: ${deterministic.burnMultiple}x
Default Alive: ${deterministic.defaultAlive}

Return ONLY valid JSON with no markdown fences:
{
  "verdict": "one sentence overall assessment grounded in the computed numbers",
  "recommendations": [
    { "category": "Revenue", "action": "specific action", "impact": "expected impact", "urgency": "immediate" }
  ],
  "keyRisks": ["top 3 financial risks"]
}

category must be one of: Revenue, Costs, Fundraising, Hiring
urgency must be one of: immediate, soon, planned`,
        },
      ],
    });

    const content = message.content[0];
    if (content.type !== "text") {
      return NextResponse.json(deterministic);
    }

    const cleaned = content.text.replace(/^```json\s*/i, "").replace(/\s*```$/, "").trim();
    const parsed = JSON.parse(cleaned) as {
      verdict?: string;
      recommendations?: Recommendation[];
      keyRisks?: string[];
    };

    const merged: AnalysisResult = {
      ...deterministic,
      verdict: parsed.verdict || deterministic.verdict,
      recommendations:
        Array.isArray(parsed.recommendations) && parsed.recommendations.length > 0
          ? parsed.recommendations
          : deterministic.recommendations,
      keyRisks:
        Array.isArray(parsed.keyRisks) && parsed.keyRisks.length > 0
          ? parsed.keyRisks
          : deterministic.keyRisks,
      source: "ai",
    };

    return NextResponse.json(merged);
  } catch {
    // Gracefully fall back to deterministic engine if upstream AI call fails.
    return NextResponse.json(deterministic);
  }
}
