"use client";

import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { LOSS, WIN, playerColor } from "@/lib/colors";
import ChartTooltip from "./ChartTooltip";

/** Single-series win/loss bars (green up, red down). */
export function NetBars({
  data,
  height = 220,
  dataKey = "net",
}: {
  data: { label: string; [k: string]: number | string }[];
  height?: number;
  dataKey?: string;
}) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={8} />
          <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(v) => `$${v}`} />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.25)" />
          <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip names={{ [dataKey]: "Net" }} />} />
          <Bar dataKey={dataKey} radius={[6, 6, 6, 6]} maxBarSize={42} animationDuration={1100}>
            {data.map((d, i) => (
              <Cell key={i} fill={(d[dataKey] as number) >= 0 ? WIN : LOSS} fillOpacity={0.9} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Grouped bars: one bar per player per period. */
export function GroupedPeriodBars({
  data,
  players,
  height = 300,
}: {
  data: { label: string; [k: string]: number | string }[];
  players: { id: string; name: string; color: number }[];
  height?: number;
}) {
  const names = Object.fromEntries(players.map((p) => [p.id, p.name]));
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -8 }} barGap={1}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} />
          <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(v) => `$${v}`} />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.25)" />
          <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip names={names} />} />
          {players.map((p, i) => (
            <Bar
              key={p.id}
              dataKey={p.id}
              name={p.name}
              fill={playerColor(p.color)}
              radius={[4, 4, 4, 4]}
              maxBarSize={18}
              animationDuration={900}
              animationBegin={i * 70}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
