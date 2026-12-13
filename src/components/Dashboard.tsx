"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Coins, Flame, History, Layers, Plus, RefreshCcw, Sparkles, Users, Wallet } from "lucide-react";
import type { Stats } from "@/lib/stats";
import { fmtChips, longDate, rebuyDecimals } from "@/lib/stats";
import { playerColor } from "@/lib/colors";
import FloatingChips from "@/components/ui/FloatingChips";
import StatTile from "@/components/ui/StatTile";
import Podium from "@/components/ui/Podium";
import AwardCard from "@/components/ui/AwardCard";
import Avatar from "@/components/ui/Avatar";
import Money from "@/components/ui/Money";
import { GlassCard, Reveal, Stagger } from "@/components/ui/Motion";
import TrendChart from "@/components/charts/TrendChart";
import EmptyState from "@/components/ui/EmptyState";
import AnimatedNumber from "@/components/ui/AnimatedNumber";

export default function Dashboard({
  stats,
  outstanding,
}: {
  stats: Stats;
  outstanding: { count: number; total: number };
}) {
  const { group, players, sessions, awards } = stats;
  const last = sessions[0];
  const hot = players.filter((p) => p.currentStreak >= 2).sort((a, b) => b.currentStreak - a.currentStreak)[0];

  return (
    <div className="space-y-8 md:space-y-12">
      {/* HERO */}
      <section className="relative -mx-4 overflow-hidden px-4 pb-4 pt-8 sm:-mx-6 sm:px-6 md:pt-14">
        <FloatingChips />
        <div className="relative z-10 mx-auto max-w-2xl text-center">
          <motion.p
            initial={{ opacity: 0, letterSpacing: "0.5em" }}
            animate={{ opacity: 1, letterSpacing: "0.2em" }}
            transition={{ duration: 1.2 }}
            className="section-title !text-[10px] sm:!text-xs"
          >
            The house always keeps score
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, scale: 0.85, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.1 }}
            className="mt-3 text-5xl font-black leading-[0.95] tracking-tighter sm:text-7xl"
          >
            <span className="text-shimmer">POKER</span>
            <br />
            <span className="text-white">NIGHT</span>
          </motion.h1>
          {group.totalSessions > 0 && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="mt-4 text-sm text-white/55 sm:text-base"
            >
              <AnimatedNumber value={group.totalSessions} format="int" className="font-bold text-white" /> nights ·{" "}
              <AnimatedNumber value={group.activePlayers} format="int" className="font-bold text-white" /> players ·{" "}
              <AnimatedNumber value={group.totalMoneyMoved} format="money" decimals={0} className="font-bold text-gold-300" /> changed hands
            </motion.p>
          )}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.75 }}
            className="mt-7 flex flex-wrap justify-center gap-3"
          >
            <Link href="/sessions/new" className="btn-gold animate-glow-pulse px-7 text-base">
              <Plus size={18} strokeWidth={3} /> Start Session
            </Link>
            {outstanding.count > 0 && (
              <Link href="/settle" className="btn-ghost relative !py-3">
                <Wallet size={16} /> Settle Up
                <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-loss-500 px-1.5 text-[10px] font-black text-white shadow-glow-loss">
                  {outstanding.count}
                </span>
              </Link>
            )}
          </motion.div>
        </div>
      </section>

      {group.totalSessions === 0 ? (
        <EmptyState title="No hands dealt yet" body="Log your first poker night and this place lights up with stats, trends, and rivalries." />
      ) : (
        <>
          {/* KPI */}
          <Stagger className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            <StatTile label="Nights Played" value={group.totalSessions} format="int" icon={<Layers size={16} />} sub={`${group.avgPlayers} players on avg`} />
            <StatTile label="Money Moved" value={group.totalMoneyMoved} format="money" tone="gold" gold icon={<Coins size={16} />} sub="all-time winnings paid out" />
            <StatTile label="Avg Pot" value={group.avgPot} format="money" icon={<Sparkles size={16} />} sub={`${fmtChips(group.totalChipsPlayed)} chips in play all-time`} />
            <StatTile label="Rebuys" value={group.totalRebuys} format="plain" decimals={rebuyDecimals(group.totalRebuys)} icon={<RefreshCcw size={16} />} sub="fresh stacks bought" />
          </Stagger>

          {/* Unsettled banner */}
          {outstanding.count > 0 && (
            <Reveal>
              <Link href="/settle" className="glass group flex items-center justify-between gap-4 border-loss-400/20 p-4 transition hover:border-gold-500/40 sm:p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-loss-500/15 text-loss-400">
                    <Wallet size={20} />
                  </div>
                  <div>
                    <p className="font-bold">
                      <Money value={outstanding.total} sign={false} className="text-gold-300" /> still on the table
                    </p>
                    <p className="text-xs text-white/50">
                      Settle everything in just {outstanding.count} payment{outstanding.count === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>
                <ArrowRight className="text-gold-400 transition-transform group-hover:translate-x-1" />
              </Link>
            </Reveal>
          )}

          {/* Podium + last night */}
          <div className="grid gap-4 lg:grid-cols-5">
            <Reveal className="lg:col-span-3">
              <div className="glass-gold h-full p-5 sm:p-6">
                <div className="mb-6 flex items-center justify-between">
                  <p className="section-title">All-time Podium</p>
                  <Link href="/leaderboard" className="flex items-center gap-1 text-xs font-semibold text-gold-300 hover:text-gold-200">
                    Full board <ArrowRight size={14} />
                  </Link>
                </div>
                <Podium
                  entries={players.map((p) => ({ id: p.id, name: p.name, color: p.color, value: p.totalNet, sub: `${p.sessions} nights` }))}
                />
              </div>
            </Reveal>

            {last && (
              <Reveal className="lg:col-span-2" delay={0.1}>
                <Link href={`/sessions/${last.id}`} className="glass group flex h-full flex-col p-5 transition hover:border-gold-500/30 sm:p-6">
                  <div className="flex items-center justify-between">
                    <p className="section-title">Last Night</p>
                    <span className="text-xs text-white/40">{longDate(last.date)}</span>
                  </div>
                  {last.winner && (
                    <div className="mt-4 flex items-center gap-3">
                      <Avatar name={last.winner.name} color={players.find((p) => p.id === last.winner!.playerId)?.color ?? 0} size={48} />
                      <div>
                        <p className="text-xs text-white/50">Took down the night</p>
                        <p className="text-xl font-black">{last.winner.name}</p>
                      </div>
                      <Money value={last.winner.net} className="ml-auto text-xl" />
                    </div>
                  )}
                  <div className="mt-5 space-y-2">
                    {last.entries.slice(0, 5).map((e, i) => {
                      const max = Math.max(...last.entries.map((x) => Math.abs(x.net)), 1);
                      const c = players.find((p) => p.id === e.playerId)?.color ?? 0;
                      return (
                        <div key={e.playerId} className="flex items-center gap-2 text-xs">
                          <span className="w-20 truncate text-white/70">{e.name}</span>
                          <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-white/5">
                            <motion.div
                              initial={{ width: 0 }}
                              whileInView={{ width: `${(Math.abs(e.net) / max) * 100}%` }}
                              viewport={{ once: true }}
                              transition={{ delay: 0.3 + i * 0.08, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                              className="h-full rounded-full"
                              style={{ background: e.net >= 0 ? playerColor(c) : "#fb7185" }}
                            />
                          </div>
                          <Money value={e.net} className="w-16 text-right" />
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-auto flex items-center gap-1 pt-4 text-xs font-semibold text-gold-300">
                    Full recap <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                  </p>
                </Link>
              </Reveal>
            )}
          </div>

          {/* Trend */}
          <Reveal>
            <GlassCard tilt={false} className="p-4 sm:p-6">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="section-title">The Race</p>
                  <p className="text-sm text-white/50">Cumulative P&L after every session. Tap a name to isolate.</p>
                </div>
                {hot && (
                  <span className="pill bg-orange-500/15 text-orange-300">
                    <Flame size={12} /> {hot.name} is on a {hot.currentStreak}-night heater
                  </span>
                )}
              </div>
              <TrendChart data={stats.trend} players={players.map((p) => ({ id: p.id, name: p.name, color: p.color }))} />
            </GlassCard>
          </Reveal>

          {/* Awards */}
          {awards.length > 0 && (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <p className="section-title">Hall of Fame (and Shame)</p>
                <Link href="/stats?tab=records" className="flex items-center gap-1 text-xs font-semibold text-gold-300">
                  All records <ArrowRight size={14} />
                </Link>
              </div>
              <div className="scrollbar-none -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-5">
                {awards.slice(0, 10).map((a, i) => (
                  <AwardCard key={a.key} award={a} index={i} className="w-48 shrink-0 sm:w-auto" />
                ))}
              </div>
            </section>
          )}

          {/* Quick links */}
          <Stagger className="grid grid-cols-3 gap-3">
            {[
              { href: "/history", label: "History", icon: History },
              { href: "/players", label: "Players", icon: Users },
              { href: "/stats", label: "Deep Stats", icon: Sparkles },
            ].map((l) => (
              <GlassCard key={l.href} className="p-0">
                <Link href={l.href} className="flex flex-col items-center gap-2 py-5 text-sm font-semibold text-white/75 hover:text-white">
                  <l.icon size={20} className="text-gold-400" />
                  {l.label}
                </Link>
              </GlassCard>
            ))}
          </Stagger>
        </>
      )}
    </div>
  );
}
