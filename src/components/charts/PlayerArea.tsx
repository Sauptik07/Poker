"use client";

import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { SeriesPoint } from "@/lib/stats";
import { shortDate } from "@/lib/stats";
import { LOSS, WIN } from "@/lib/colors";
import ChartTooltip from "./ChartTooltip";

/** Cumulative P&L area with a gradient that flips colour at zero. */
export default function PlayerArea({ series, height = 260 }: { series: SeriesPoint[]; height?: number }) {
  const data = [{ label: "Start", cum: 0 }, ...series.map((s) => ({ label: shortDate(s.date), cum: s.cum }))];
  const vals = data.map((d) => d.cum);
  const max = Math.max(...vals, 0);
  const min = Math.min(...vals, 0);
  const off = max - min === 0 ? 0.5 : max / (max - min);
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <defs>
            <linearGradient id="pa-stroke" x1="0" y1="0" x2="0" y2="1">
              <stop offset={off} stopColor={WIN} />
              <stop offset={off} stopColor={LOSS} />
            </linearGradient>
            <linearGradient id="pa-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={WIN} stopOpacity={0.35} />
              <stop offset={off} stopColor={WIN} stopOpacity={0.04} />
              <stop offset={off} stopColor={LOSS} stopOpacity={0.04} />
              <stop offset="1" stopColor={LOSS} stopOpacity={0.35} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={20} />
          <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(v) => `$${v}`} />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.25)" strokeDasharray="4 4" />
          <Tooltip content={<ChartTooltip names={{ cum: "Running total" }} />} />
          <Area type="monotone" dataKey="cum" stroke="url(#pa-stroke)" strokeWidth={2.5} fill="url(#pa-fill)" animationDuration={1500} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
