"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { playerColor } from "@/lib/colors";
import type { TrendRow } from "@/lib/stats";
import ChartTooltip from "./ChartTooltip";

export interface SeriesMeta {
  id: string;
  name: string;
  color: number;
}

/** Cumulative P&L lines, one per player. Tap legend chips to focus. */
export default function TrendChart({
  data,
  players,
  height = 320,
}: {
  data: TrendRow[];
  players: SeriesMeta[];
  height?: number;
}) {
  const [focus, setFocus] = useState<string | null>(null);
  const names = useMemo(() => Object.fromEntries(players.map((p) => [p.id, p.name])), [players]);
  const rows = useMemo(() => [{ label: "Start", date: "", sessionId: "start", ...Object.fromEntries(players.map((p) => [p.id, 0])) }, ...data], [data, players]);

  return (
    <div>
      <div className="scrollbar-none -mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {players.map((p) => {
          const on = !focus || focus === p.id;
          return (
            <motion.button
              key={p.id}
              whileTap={{ scale: 0.92 }}
              onClick={() => setFocus((f) => (f === p.id ? null : p.id))}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all ${
                on ? "border-white/15 bg-white/[0.06] text-white" : "border-transparent text-white/30"
              }`}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: playerColor(p.color), boxShadow: on ? `0 0 8px ${playerColor(p.color)}` : "none" }} />
              {p.name}
            </motion.button>
          );
        })}
      </div>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} />
            <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(v) => `$${v}`} />
            <ReferenceLine y={0} stroke="rgba(255,255,255,0.25)" strokeDasharray="4 4" />
            <Tooltip content={<ChartTooltip names={names} />} />
            {players.map((p, i) => {
              const on = !focus || focus === p.id;
              return (
                <Line
                  key={p.id}
                  type="monotone"
                  dataKey={p.id}
                  name={p.name}
                  stroke={playerColor(p.color)}
                  strokeWidth={focus === p.id ? 3.5 : 2.2}
                  strokeOpacity={on ? 1 : 0.08}
                  dot={false}
                  activeDot={on ? { r: 5, strokeWidth: 0 } : false}
                  connectNulls
                  animationDuration={1400}
                  animationBegin={i * 90}
                />
              );
            })}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
