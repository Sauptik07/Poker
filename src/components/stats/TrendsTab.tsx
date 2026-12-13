"use client";

import { useMemo, useState } from "react";
import type { Stats } from "@/lib/stats";
import { playerColor } from "@/lib/colors";
import TrendChart from "@/components/charts/TrendChart";
import { GroupedPeriodBars, NetBars } from "@/components/charts/PeriodBars";
import Segmented from "@/components/ui/Segmented";
import Money from "@/components/ui/Money";
import { GlassCard, Reveal } from "@/components/ui/Motion";

export default function TrendsTab({ stats }: { stats: Stats }) {
  const [period, setPeriod] = useState<"month" | "year">("month");
  const [who, setWho] = useState<string>("all");
  const meta = stats.players.map((p) => ({ id: p.id, name: p.name, color: p.color }));
  const rows = period === "month" ? stats.monthly : stats.yearly;
  const recentRows = period === "month" ? rows.slice(-12) : rows;

  const player = stats.players.find((p) => p.id === who);
  const weekdayData = useMemo(() => {
    if (player) return player.byWeekday.map((w) => ({ label: w.day, net: w.net }));
    // group: money moved per weekday
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const acc = days.map((d) => ({ label: d, net: 0, sessions: 0 }));
    for (const s of stats.sessions) {
      const i = new Date(s.date + "T00:00:00Z").getUTCDay();
      acc[i].net += s.moneyMoved;
      acc[i].sessions++;
    }
    return acc.map((a) => ({ label: a.label, net: Math.round(a.net * 100) / 100 }));
  }, [player, stats.sessions]);

  // Period table: per-period winner
  const periodWinners = [...rows].reverse().map((r) => {
    let best: { id: string; v: number } | null = null;
    let worst: { id: string; v: number } | null = null;
    for (const p of stats.players) {
      const v = r[p.id];
      if (typeof v !== "number") continue;
      if (!best || v > best.v) best = { id: p.id, v };
      if (!worst || v < worst.v) worst = { id: p.id, v };
    }
    return { row: r, best, worst };
  });
  const nameOf = (id?: string) => stats.players.find((p) => p.id === id);

  return (
    <div className="space-y-5">
      <Reveal>
        <GlassCard tilt={false} className="p-4 sm:p-6">
          <p className="section-title mb-1">Cumulative P&L</p>
          <p className="mb-3 text-sm text-white/45">Everyone&apos;s running total after each session.</p>
          <TrendChart data={stats.trend} players={meta} height={360} />
        </GlassCard>
      </Reveal>

      <Reveal>
        <GlassCard tilt={false} className="p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="section-title mb-1">Winnings by {period}</p>
              <p className="text-sm text-white/45">Who cashed in, and when.</p>
            </div>
            <Segmented
              id="trend-period"
              size="sm"
              value={period}
              onChange={setPeriod}
              options={[
                { value: "month", label: "Monthly" },
                { value: "year", label: "Yearly" },
              ]}
            />
          </div>
          <GroupedPeriodBars data={recentRows} players={meta} />
        </GlassCard>
      </Reveal>

      <div className="grid gap-5 lg:grid-cols-2">
        <Reveal>
          <GlassCard tilt={false} className="h-full p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="section-title mb-1">Day of the week</p>
                <p className="text-sm text-white/45">{player ? `${player.name}'s net by weekday` : "Money moved by weekday"}</p>
              </div>
              <select value={who} onChange={(e) => setWho(e.target.value)} className="input !w-auto !py-1.5 !text-xs">
                <option value="all">Whole group</option>
                {stats.players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <NetBars data={weekdayData} />
          </GlassCard>
        </Reveal>

        <Reveal delay={0.05}>
          <GlassCard tilt={false} className="h-full p-4 sm:p-6">
            <p className="section-title mb-3">{period === "month" ? "Monthly" : "Yearly"} champions</p>
            <div className="max-h-[260px] space-y-2 overflow-y-auto pr-1">
              {periodWinners.map(({ row, best, worst }) => {
                const b = nameOf(best?.id);
                const w = nameOf(worst?.id);
                return (
                  <div key={row.key} className="flex items-center justify-between gap-2 rounded-xl bg-black/20 px-3 py-2 text-sm">
                    <div>
                      <p className="font-bold">{row.label}</p>
                      <p className="text-[11px] text-white/40">
                        {row.sessions} night{row.sessions === 1 ? "" : "s"} · ${(row.moneyMoved as number).toFixed(0)} moved
                      </p>
                    </div>
                    <div className="text-right text-xs">
                      {b && best && best.v > 0 && (
                        <p>
                          👑 <span style={{ color: playerColor(b.color) }} className="font-semibold">{b.name}</span> <Money value={best.v} />
                        </p>
                      )}
                      {w && worst && worst.v < 0 && (
                        <p className="text-white/50">
                          💸 {w.name} <Money value={worst.v} />
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </Reveal>
      </div>
    </div>
  );
}
