"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Bar, BarChart, CartesianGrid, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Stats } from "@/lib/stats";
import { fmtChips, rebuyDecimals } from "@/lib/stats";
import { BUY_IN_CHIPS, BUY_IN_DOLLARS, CHIP_TO_DOLLAR } from "@/lib/constants";
import { GOLD, LOSS, playerColor } from "@/lib/colors";
import Avatar from "@/components/ui/Avatar";
import Money from "@/components/ui/Money";
import PokerChip from "@/components/ui/PokerChip";
import AnimatedNumber from "@/components/ui/AnimatedNumber";
import { GlassCard, Item, Reveal, Stagger } from "@/components/ui/Motion";
import ChartTooltip from "@/components/charts/ChartTooltip";

export default function ChipsTab({ stats }: { stats: Stats }) {
  const ps = stats.players;
  const rebuyers = ps.filter((p) => p.rebuySessions > 0).sort((a, b) => b.rebuyPaidOff / b.rebuySessions - a.rebuyPaidOff / a.rebuySessions || b.rebuySessions - a.rebuySessions);
  const rebuyChart = ps
    .filter((p) => p.avgNetWithRebuy !== null || p.avgNetWithoutRebuy !== null)
    .map((p) => ({ label: p.name, without: p.avgNetWithoutRebuy ?? 0, with: p.avgNetWithRebuy ?? 0 }));
  const byStack = [...ps].sort((a, b) => b.avgFinalChips - a.avgFinalChips);
  const maxStack = Math.max(1, ...ps.map((p) => p.maxFinalChips));

  return (
    <div className="space-y-5">
      {/* Chip math */}
      <Stagger className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Item className="glass-gold flex items-center gap-3 p-4">
          <PokerChip size={44} color="#b91c1c" label="$" />
          <div>
            <p className="label !mb-0">One buy-in</p>
            <p className="num text-lg font-black">{fmtChips(BUY_IN_CHIPS)} = ${BUY_IN_DOLLARS}</p>
          </div>
        </Item>
        <Item className="glass p-4">
          <p className="label !mb-0">$1 buys</p>
          <p className="num text-lg font-black">{fmtChips(1 / CHIP_TO_DOLLAR)} chips</p>
        </Item>
        <Item className="glass p-4">
          <p className="label !mb-0">Chips played all-time</p>
          <p className="text-lg font-black"><AnimatedNumber value={stats.group.totalChipsPlayed} format="chips" /></p>
        </Item>
        <Item className="glass p-4">
          <p className="label !mb-0">Rebuys all-time</p>
          <p className="text-lg font-black"><AnimatedNumber value={stats.group.totalRebuys} format="plain" decimals={rebuyDecimals(stats.group.totalRebuys)} /></p>
        </Item>
      </Stagger>

      {/* Stack sizes */}
      <Reveal>
        <GlassCard tilt={false} className="p-4 sm:p-6">
          <p className="section-title mb-1">Stack sizes</p>
          <p className="mb-4 text-xs text-white/40">Average chips at the end of the night vs average bought in. The faint bar is their biggest stack ever.</p>
          <div className="space-y-3">
            {byStack.map((p, i) => (
              <Link key={p.id} href={`/players/${p.id}`} className="grid grid-cols-[96px_1fr_auto] items-center gap-3 text-xs sm:grid-cols-[140px_1fr_auto]">
                <span className="flex items-center gap-2 truncate font-semibold">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: playerColor(p.color) }} />
                  <span className="truncate">{p.name}</span>
                </span>
                <div className="relative h-5 rounded-md bg-white/[0.03]">
                  <motion.div initial={{ width: 0 }} whileInView={{ width: `${(p.maxFinalChips / maxStack) * 100}%` }} viewport={{ once: true }} transition={{ duration: 1, delay: i * 0.05 }} className="absolute inset-y-0 left-0 rounded-md" style={{ background: playerColor(p.color), opacity: 0.12 }} />
                  <motion.div initial={{ width: 0 }} whileInView={{ width: `${(p.avgFinalChips / maxStack) * 100}%` }} viewport={{ once: true }} transition={{ duration: 1, delay: 0.2 + i * 0.05 }} className="absolute inset-y-1 left-0 rounded-md" style={{ background: playerColor(p.color) }} />
                  <div className="absolute inset-y-0 w-0.5 bg-white/70" style={{ left: `${(p.avgInvestedChips / maxStack) * 100}%` }} title="avg bought in" />
                </div>
                <span className="num w-24 text-right text-white/70">
                  {fmtChips(p.avgFinalChips)} <span className="text-white/30">/ {fmtChips(p.avgInvestedChips)}</span>
                </span>
              </Link>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-white/35">White tick = average chips bought in. Bar past the tick means they leave with more than they brought.</p>
        </GlassCard>
      </Reveal>

      {/* Rebuy analysis */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Reveal>
          <GlassCard tilt={false} className="h-full p-4 sm:p-6">
            <p className="section-title mb-1">Does rebuying pay?</p>
            <p className="mb-3 text-xs text-white/40">Average result on nights with a rebuy vs nights without.</p>
            {rebuyChart.length === 0 ? (
              <p className="text-sm text-white/40">No rebuys yet.</p>
            ) : (
              <div style={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rebuyChart} margin={{ top: 8, right: 4, bottom: 0, left: -8 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 10 }} />
                    <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => `$${v}`} />
                    <ReferenceLine y={0} stroke="rgba(255,255,255,0.25)" />
                    <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip names={{ without: "No rebuy", with: "With rebuy" }} />} />
                    <Legend wrapperStyle={{ fontSize: 11 }} formatter={(v) => (v === "with" ? "With rebuy" : "No rebuy")} />
                    <Bar dataKey="without" fill={GOLD} radius={[4, 4, 4, 4]} maxBarSize={22} animationDuration={900} />
                    <Bar dataKey="with" fill={LOSS} radius={[4, 4, 4, 4]} maxBarSize={22} animationDuration={900} animationBegin={200} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </GlassCard>
        </Reveal>

        <Reveal delay={0.05}>
          <GlassCard tilt={false} className="h-full p-4 sm:p-6">
            <p className="section-title mb-1">Rebuy redemption</p>
            <p className="mb-4 text-xs text-white/40">
              A rebuy <b className="text-white/70">paid off</b> if they cashed out more chips than the rebuy cost, so they lost less than if they&apos;d walked away. A <b className="text-white/70">comeback</b> means they finished up for the night.
            </p>
            {rebuyers.length === 0 ? (
              <p className="text-sm text-white/40">Nobody has rebought yet.</p>
            ) : (
              <div className="space-y-2.5">
                {rebuyers.map((p, i) => {
                  const rate = p.rebuyPaidOff / p.rebuySessions;
                  return (
                    <div key={p.id} className="flex items-center gap-3">
                      <Avatar name={p.name} color={p.color} size={32} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between text-xs">
                          <span className="truncate font-bold">{p.name}</span>
                          <span className="text-white/50">
                            {p.rebuyPaidOff}/{p.rebuySessions} paid off · {p.rebuyComebacks} comeback{p.rebuyComebacks === 1 ? "" : "s"}
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/5">
                          <motion.div
                            initial={{ width: 0 }}
                            whileInView={{ width: `${rate * 100}%` }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.9, delay: i * 0.06 }}
                            className="h-full rounded-full bg-gradient-to-r from-gold-600 to-gold-300"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </GlassCard>
        </Reveal>
      </div>

      {/* Full table */}
      <Reveal>
        <GlassCard tilt={false} className="p-0">
          <div className="scrollbar-none overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-white/5 text-left text-[11px] uppercase tracking-wider text-white/40">
                  <th className="p-3 pl-5">Player</th>
                  <th className="p-3 text-right">Avg in</th>
                  <th className="p-3 text-right">Avg out</th>
                  <th className="p-3 text-right">Best stack</th>
                  <th className="p-3 text-right">Biggest buy-in</th>
                  <th className="p-3 text-right">Rebuys</th>
                  <th className="p-3 text-right">Invested</th>
                  <th className="p-3 pr-5 text-right">ROI</th>
                </tr>
              </thead>
              <tbody>
                {ps.map((p) => (
                  <tr key={p.id} className="border-b border-white/[0.03] hover:bg-white/[0.02]">
                    <td className="p-3 pl-5 font-semibold">
                      <Link href={`/players/${p.id}`} className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ background: playerColor(p.color) }} />
                        {p.name}
                      </Link>
                    </td>
                    <td className="num p-3 text-right text-white/70">{fmtChips(p.avgInvestedChips)}</td>
                    <td className="num p-3 text-right">{fmtChips(p.avgFinalChips)}</td>
                    <td className="num p-3 text-right text-win">{fmtChips(p.maxFinalChips)}</td>
                    <td className="num p-3 text-right text-loss">{fmtChips(p.maxInvested?.chips ?? 0)}</td>
                    <td className="num p-3 text-right">{p.totalRebuys}</td>
                    <td className="p-3 text-right"><Money value={p.totalInvested} sign={false} className="text-white/70" /></td>
                    <td className={`num p-3 pr-5 text-right font-bold ${p.roi >= 0 ? "text-win" : "text-loss"}`}>
                      {p.roi >= 0 ? "+" : ""}
                      {(p.roi * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </Reveal>
    </div>
  );
}
