"use client";

import { PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer } from "recharts";
import type { PlayerStats } from "@/lib/stats";
import { playerColor } from "@/lib/colors";

/** Normalises a handful of stats to 0–100 across the whole group and overlays two players. */
export default function RadarCompare({
  a,
  b,
  all,
  height = 280,
}: {
  a: PlayerStats;
  b: PlayerStats;
  all: PlayerStats[];
  height?: number;
}) {
  const axes: { key: string; get: (p: PlayerStats) => number }[] = [
    { key: "Profit", get: (p) => p.totalNet },
    { key: "Win rate", get: (p) => p.winRate },
    { key: "ROI", get: (p) => p.roi },
    { key: "Steadiness", get: (p) => -p.stdDev },
    { key: "Avg stack", get: (p) => p.avgFinalChips },
    { key: "Attendance", get: (p) => p.sessions },
  ];
  const norm = (get: (p: PlayerStats) => number, p: PlayerStats) => {
    const vals = all.map(get);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    return max === min ? 60 : Math.round(15 + ((get(p) - min) / (max - min)) * 85);
  };
  const data = axes.map((ax) => ({ axis: ax.key, a: norm(ax.get, a), b: norm(ax.get, b) }));
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="rgba(255,255,255,0.1)" />
          <PolarAngleAxis dataKey="axis" tick={{ fill: "rgba(255,255,255,0.55)", fontSize: 11 }} />
          <Radar dataKey="a" stroke={playerColor(a.color)} fill={playerColor(a.color)} fillOpacity={0.25} strokeWidth={2} animationDuration={1000} />
          <Radar dataKey="b" stroke={playerColor(b.color)} fill={playerColor(b.color)} fillOpacity={0.25} strokeWidth={2} animationDuration={1000} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
