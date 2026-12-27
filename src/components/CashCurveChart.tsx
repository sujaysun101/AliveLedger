"use client";

import { useState } from "react";
import { fmtCompact, type ForecastMonth } from "@/lib/finance";

export interface ChartSeries {
  id: string;
  name: string;
  color: string;
  rows: ForecastMonth[];
}

interface CashCurveChartProps {
  series: ChartSeries[];
  threshold?: number;
  height?: number;
  showArea?: boolean;
}

export function CashCurveChart({
  series,
  threshold,
  height = 280,
  showArea = true,
}: CashCurveChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const validSeries = series.filter((s) => s.rows.length > 0);
  if (validSeries.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-lg border border-slate-800 bg-slate-950/60 text-sm text-slate-400">
        No projection data to display.
      </div>
    );
  }

  const width = 760;
  const padL = 62;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxMonths = Math.max(...validSeries.map((s) => s.rows.length), 1);
  const allCash = validSeries.flatMap((s) => s.rows.map((r) => r.cash));
  if (typeof threshold === "number" && Number.isFinite(threshold)) {
    allCash.push(threshold);
  }
  allCash.push(0);

  const rawMin = Math.min(...allCash);
  const rawMax = Math.max(...allCash);
  const span = Math.max(rawMax - rawMin, 10000);
  const minY = rawMin - span * 0.08;
  const maxY = rawMax + span * 0.1;

  const xFor = (monthIdx: number) =>
    maxMonths === 1 ? padL + plotW / 2 : padL + (monthIdx / (maxMonths - 1)) * plotW;

  const yFor = (val: number) =>
    padT + ((maxY - val) / (maxY - minY)) * plotH;

  const yTicks = 4;
  const tickValues = Array.from({ length: yTicks + 1 }, (_, i) => minY + ((maxY - minY) * i) / yTicks);

  const zeroY = yFor(0);
  const thresholdY =
    typeof threshold === "number" && threshold >= minY && threshold <= maxY
      ? yFor(threshold)
      : null;

  const primary = validSeries[0];
  const lowPoint = primary.rows.reduce((min, r) => (r.cash < min.cash ? r : min), primary.rows[0]);
  const lowIdx = primary.rows.indexOf(lowPoint);

  const xLabelStep = maxMonths <= 12 ? 2 : maxMonths <= 24 ? 3 : 6;

  return (
    <div className="w-full space-y-2">
      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[460px] select-none"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            {validSeries.map((s) => (
              <linearGradient key={s.id} id={`grad-${s.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity="0.26" />
                <stop offset="100%" stopColor={s.color} stopOpacity="0.01" />
              </linearGradient>
            ))}
          </defs>

          {/* Horizontal grid lines & Y axis labels */}
          {tickValues.map((tv, i) => {
            const y = yFor(tv);
            return (
              <g key={i}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#1e293b"
                  strokeWidth="1"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[10px] font-mono"
                >
                  {fmtCompact(tv)}
                </text>
              </g>
            );
          })}

          {/* Zero baseline */}
          {zeroY >= padT && zeroY <= padT + plotH && (
            <line
              x1={padL}
              y1={zeroY}
              x2={width - padR}
              y2={zeroY}
              stroke="#475569"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
          )}

          {/* Low-cash warning threshold line */}
          {thresholdY !== null && (
            <g>
              <line
                x1={padL}
                y1={thresholdY}
                x2={width - padR}
                y2={thresholdY}
                stroke="#f59e0b"
                strokeWidth="1.5"
                strokeDasharray="5 4"
              />
              <text
                x={width - padR - 4}
                y={Math.max(thresholdY - 5, padT + 10)}
                textAnchor="end"
                className="fill-amber-400 text-[10px] font-medium"
              >
                Alert {fmtCompact(threshold!)}
              </text>
            </g>
          )}

          {/* X axis labels */}
          {primary.rows.map((r, i) => {
            if (i !== 0 && i !== primary.rows.length - 1 && i % xLabelStep !== 0) return null;
            return (
              <text
                key={r.month}
                x={xFor(i)}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-500 text-[10px] font-mono"
              >
                M{r.month}
              </text>
            );
          })}

          {/* Series paths */}
          {validSeries.map((s) => {
            const pts = s.rows.map((r, i) => `${xFor(i)},${yFor(r.cash)}`).join(" ");
            const areaD = `M ${xFor(0)},${yFor(s.rows[0].cash)} ${s.rows
              .map((r, i) => `L ${xFor(i)},${yFor(r.cash)}`)
              .join(" ")} L ${xFor(s.rows.length - 1)},${Math.min(zeroY, padT + plotH)} L ${xFor(0)},${Math.min(zeroY, padT + plotH)} Z`;

            return (
              <g key={s.id}>
                {showArea && validSeries.length === 1 && (
                  <path d={areaD} fill={`url(#grad-${s.id})`} />
                )}
                <polyline
                  fill="none"
                  stroke={s.color}
                  strokeWidth={validSeries.length === 1 ? "2.5" : "2.2"}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={pts}
                />
              </g>
            );
          })}

          {/* Low point marker for single series */}
          {validSeries.length === 1 && (
            <g>
              <circle
                cx={xFor(lowIdx)}
                cy={yFor(lowPoint.cash)}
                r="5"
                fill={typeof threshold === "number" && lowPoint.cash < threshold ? "#ef4444" : "#10b981"}
                stroke="#020617"
                strokeWidth="2"
              />
            </g>
          )}

          {/* Hover vertical line & points */}
          {hoverIdx !== null && hoverIdx < maxMonths && (
            <g>
              <line
                x1={xFor(hoverIdx)}
                y1={padT}
                x2={xFor(hoverIdx)}
                y2={padT + plotH}
                stroke="#64748b"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              {validSeries.map((s) => {
                const row = s.rows[hoverIdx];
                if (!row) return null;
                return (
                  <circle
                    key={s.id}
                    cx={xFor(hoverIdx)}
                    cy={yFor(row.cash)}
                    r="4.5"
                    fill={s.color}
                    stroke="#020617"
                    strokeWidth="2"
                  />
                );
              })}
            </g>
          )}

          {/* Invisible hover columns */}
          {Array.from({ length: maxMonths }, (_, i) => {
            const colW = plotW / maxMonths;
            return (
              <rect
                key={i}
                x={xFor(i) - colW / 2}
                y={padT}
                width={colW}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
              />
            );
          })}
        </svg>
      </div>

      {/* Interactive readout / legend bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          {validSeries.map((s) => {
            const row = hoverIdx !== null ? s.rows[hoverIdx] : s.rows[s.rows.length - 1];
            return (
              <div key={s.id} className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                <span className="text-slate-300 font-medium">{s.name}</span>
                {row && (
                  <span className="font-mono text-slate-400">
                    {fmtCompact(row.cash)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <div className="font-mono text-[11px] text-slate-400">
          {hoverIdx !== null && primary.rows[hoverIdx]
            ? `Month ${primary.rows[hoverIdx].month} (${primary.rows[hoverIdx].label}) · MRR ${fmtCompact(primary.rows[hoverIdx].mrr)} · Net burn ${fmtCompact(primary.rows[hoverIdx].burn)}`
            : `Low point: Month ${lowPoint.month} (${lowPoint.label}) at ${fmtCompact(lowPoint.cash)}`}
        </div>
      </div>
    </div>
  );
}
