"use client";

import { fmtMoney } from "@/lib/stats";

interface Item {
  name?: string | number;
  value?: number | string | (number | string)[];
  color?: string;
  dataKey?: string | number;
}

export default function ChartTooltip({
  active,
  payload,
  label,
  names,
  money = true,
}: {
  active?: boolean;
  payload?: Item[];
  label?: string | number;
  names?: Record<string, string>;
  money?: boolean;
}) {
  if (!active || !payload?.length) return null;
  const rows = [...payload]
    .filter((p) => typeof p.value === "number")
    .sort((a, b) => (b.value as number) - (a.value as number));
  return (
    <div className="min-w-[160px] rounded-xl border border-gold-500/25 bg-ink-950/95 px-3 py-2.5 shadow-card backdrop-blur-xl">
      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-gold-300/80">{label}</p>
      <div className="space-y-1">
        {rows.slice(0, 10).map((p) => (
          <div key={String(p.dataKey)} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-white/75">
              <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
              {names?.[String(p.dataKey)] ?? p.name}
            </span>
            <span className={`num font-semibold ${(p.value as number) >= 0 ? "text-win" : "text-loss"}`}>
              {money ? fmtMoney(p.value as number) : p.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
