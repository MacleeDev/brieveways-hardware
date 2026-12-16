"use client";

import { useState } from "react";
import { Table2 } from "lucide-react";

// Single-series charts: one brand hue (validated), no legend, hairline grid,
// <=24px columns with 4px rounded data-ends, hover tooltip, table view.
const HUE = "#f26b1d";
const GRID = "#e9e6e0";
const TEXT = "#6b7280";

type Datum = { label: string; value: number; sub?: string };
// Serializable format option (server components can't pass functions to client components).
type Fmt = "number" | "kes";
const FORMATS: Record<Fmt, (v: number) => string> = {
  number: (v) => v.toLocaleString("en-KE"),
  kes: (v) => `KES ${v.toLocaleString("en-KE")}`,
};

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}
const compact = (v: number) => (v >= 1_000_000 ? `${+(v / 1e6).toFixed(1)}M` : v >= 10_000 ? `${Math.round(v / 1000)}K` : v.toLocaleString("en-KE"));

function TableView({ data, valueLabel, format }: { data: Datum[]; valueLabel: string; format: (v: number) => string }) {
  return (
    <div className="max-h-72 overflow-y-auto">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-white text-left text-xs uppercase text-steel"><tr><th className="py-2">Period</th><th className="py-2 text-right">{valueLabel}</th></tr></thead>
        <tbody className="divide-y divide-char/5">{data.map((d) => <tr key={d.label}><td className="py-1.5">{d.label}</td><td className="py-1.5 text-right tabular-nums">{format(d.value)}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

export function ColumnChart({ data, valueLabel, format: fmt = "number", height = 220 }: { data: Datum[]; valueLabel: string; format?: Fmt; height?: number }) {
  const format = FORMATS[fmt];
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const W = 720, H = height, padL = 48, padB = 26, padT = 18;
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const band = (W - padL) / Math.max(data.length, 1);
  const bw = Math.min(24, band - 2);
  const y = (v: number) => padT + (H - padT - padB) * (1 - v / max);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const peak = data.reduce((m, d, i) => (d.value > (data[m]?.value ?? -1) ? i : m), 0);
  const every = Math.ceil(data.length / 10);
  const allZero = data.every((d) => d.value === 0);

  return (
    <div>
      <div className="mb-2 flex justify-end">
        <button onClick={() => setTable((t) => !t)} className="inline-flex items-center gap-1 text-xs text-steel hover:text-ink"><Table2 className="h-3.5 w-3.5" /> {table ? "Chart view" : "Table view"}</button>
      </div>
      {table ? (
        <TableView data={data} valueLabel={valueLabel} format={format} />
      ) : (
        <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${valueLabel} column chart`}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={padL} x2={W} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
                <text x={padL - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill={TEXT}>{compact(t)}</text>
              </g>
            ))}
            {data.map((d, i) => {
              const x = padL + band * i + (band - bw) / 2;
              const top = y(d.value);
              const h = H - padB - top;
              const r = Math.min(4, h);
              return (
                <g key={d.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                  <rect x={padL + band * i} y={padT} width={band} height={H - padT - padB} fill="transparent" />
                  {h > 0 && (
                    <path d={`M${x},${H - padB} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${H - padB} Z`} fill={HUE} opacity={hover == null || hover === i ? 1 : 0.45} />
                  )}
                  {i % every === 0 && <text x={x + bw / 2} y={H - 8} textAnchor="middle" fontSize={11} fill={TEXT}>{d.label}</text>}
                  {i === peak && d.value > 0 && hover == null && <text x={x + bw / 2} y={top - 5} textAnchor="middle" fontSize={11} fontWeight={600} fill="#121417">{compact(d.value)}</text>}
                </g>
              );
            })}
          </svg>
          {allZero && <p className="absolute inset-0 flex items-center justify-center text-sm text-steel">No sales in this period yet</p>}
          {hover != null && data[hover] && (
            <div className="pointer-events-none absolute top-0 rounded-md bg-ink px-3 py-2 text-xs text-white shadow-lg" style={{ left: `${Math.min(80, ((padL + band * hover) / W) * 100)}%` }}>
              <p className="font-semibold">{data[hover].label}</p>
              <p>{valueLabel}: {format(data[hover].value)}</p>
              {data[hover].sub && <p className="text-white/60">{data[hover].sub}</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function BarList({ data, format: fmt = "number", valueLabel }: { data: Datum[]; format?: Fmt; valueLabel: string }) {
  const format = FORMATS[fmt];
  const max = Math.max(...data.map((d) => d.value), 1);
  if (!data.length) return <p className="py-6 text-center text-sm text-steel">No data yet</p>;
  return (
    <ul className="space-y-3" aria-label={valueLabel}>
      {data.map((d) => (
        <li key={d.label} className="group" title={`${d.label}: ${format(d.value)}${d.sub ? ` · ${d.sub}` : ""}`}>
          <div className="mb-1 flex justify-between gap-3 text-sm">
            <span className="truncate text-ink">{d.label}</span>
            <span className="shrink-0 tabular-nums text-char">{format(d.value)}</span>
          </div>
          <div className="h-2.5 w-full">
            <div className="h-full rounded-r-[4px] transition-opacity group-hover:opacity-80" style={{ width: `${Math.max(2, (d.value / max) * 100)}%`, background: HUE }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
