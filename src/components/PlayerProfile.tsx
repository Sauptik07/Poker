"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Flame, Percent, Snowflake, Target, TrendingDown, TrendingUp, Trophy, Waves } from "lucide-react";
import type { Stats } from "@/lib/stats";
import { fmtChips, h2hFor, longDate, rebuyDecimals } from "@/lib/stats";
import { playerColor } from "@/lib/colors";
import Avatar from "@/components/ui/Avatar";
import AnimatedNumber from "@/components/ui/AnimatedNumber";
import StatTile from "@/components/ui/StatTile";
import Money from "@/components/ui/Money";
import FormDots from "@/components/ui/FormDots";
import AwardCard from "@/components/ui/AwardCard";
import EmptyState from "@/components/ui/EmptyState";
import { GlassCard, Reveal, Stagger } from "@/components/ui/Motion";
import PlayerArea from "@/components/charts/PlayerArea";
import { NetBars } from "@/components/charts/PeriodBars";

export default function PlayerProfile({
  stats,
  playerId,
  name,
  balance,
}: {
  stats: Stats;
  playerId: string;
  name: string;
  balance: number | null;
}) {
  const p = stats.players.find((x) => x.id === playerId);
  const rank = stats.players.findIndex((x) => x.id === playerId) + 1;

  if (!p) {
    return (
      <div>
        <BackLink />
        <EmptyState title={`${name} hasn't played yet`} body="Deal them in next session." />
      </div>
    );
  }

  const c = playerColor(p.color);
  const awards = stats.awards.filter((a) => a.playerId === p.id);
  const rivals = stats.players
    .filter((o) => o.id !== p.id)
    .map((o) => ({ o, h: h2hFor(stats.h2h, p.id, o.id) }))
    .filter((x) => x.h)
    .sort((a, b) => b.h!.sessions - a.h!.sessions);
  const recent = stats.sessions.filter((s) => s.entries.some((e) => e.playerId === p.id)).slice(0, 8);

  return (
    <div className="space-y-6 md:space-y-8">
      <BackLink />

      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-white/[0.07] p-6 sm:p-8" style={{ background: `radial-gradient(600px 300px at 0% 0%, ${c}33, transparent 70%), rgba(255,255,255,0.025)` }}>
        <motion.div
          className="absolute -right-16 -top-16 h-64 w-64 rounded-full blur-3xl"
          style={{ background: c, opacity: 0.18 }}
          animate={{ scale: [1, 1.15, 1] }}
          transition={{ duration: 6, repeat: Infinity }}
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 160, damping: 12 }}>
            <Avatar name={p.name} color={p.color} size={96} />
          </motion.div>
          <div className="flex-1">
            <p className="section-title">Rank #{rank} of {stats.players.length}</p>
            <h1 className="mt-1 text-4xl font-black tracking-tight sm:text-5xl">{p.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-white/55">
              <span>{p.wins}W – {p.losses}L{p.pushes ? ` – ${p.pushes}E` : ""}</span>
              <FormDots form={p.form} />
              {p.currentStreak >= 2 && <span className="pill bg-orange-500/15 text-orange-300"><Flame size={11} /> {p.currentStreak}-night heater</span>}
              {p.currentStreak <= -2 && <span className="pill bg-sky-500/15 text-sky-300"><Snowflake size={11} /> cold for {-p.currentStreak}</span>}
            </div>
          </div>
          <div className="sm:text-right">
            <p className="label !mb-0">All-time</p>
            <p className={`text-5xl font-black tracking-tighter ${p.totalNet >= 0 ? "text-win" : "text-loss"}`}>
              <AnimatedNumber value={p.totalNet} format="signed" />
            </p>
            {balance !== null && Math.abs(balance) >= 0.01 && (
              <Link href="/settle" className="mt-1 inline-block text-xs text-white/50 hover:text-gold-300">
                {balance > 0 ? "Owed " : "Owes "}
                <Money value={Math.abs(balance)} sign={false} className="text-gold-300" /> right now →
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Tiles */}
      <Stagger className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Win rate" value={p.winRate * 100} format="plain" decimals={0} suffix="%" icon={<Percent size={16} />} sub={`${p.sessions} nights played`} />
        <StatTile label="ROI" value={p.roi * 100} format="pct" decimals={1} tone={p.roi >= 0 ? "win" : "loss"} icon={<Target size={16} />} sub={<>on <Money value={p.totalInvested} sign={false} /> bought in</>} />
        <StatTile label="Avg night" value={p.avgNet} format="signed" tone={p.avgNet >= 0 ? "win" : "loss"} icon={<Waves size={16} />} sub={`±$${p.stdDev.toFixed(2)} swing`} />
        <StatTile label="Best streak" value={p.longestWinStreak} format="int" tone="gold" icon={<Trophy size={16} />} sub={`worst skid: ${p.longestLossStreak}`} />
        <StatTile label="Best night" value={p.best?.net ?? 0} format="signed" tone="win" icon={<TrendingUp size={16} />} sub={p.best ? longDate(p.best.date) : ""} />
        <StatTile label="Worst night" value={p.worst?.net ?? 0} format="signed" tone="loss" icon={<TrendingDown size={16} />} sub={p.worst ? longDate(p.worst.date) : ""} />
        <StatTile label="Avg stack" value={p.avgFinalChips} format="chips" sub={`bought ${fmtChips(p.avgInvestedChips)} on avg`} />
        <StatTile label="Rebuys" value={p.totalRebuys} format="plain" decimals={rebuyDecimals(p.totalRebuys)} sub={p.rebuySessions ? `${p.rebuyPaidOff}/${p.rebuySessions} paid off` : "never rebought"} />
      </Stagger>

      {/* Chart */}
      <Reveal>
        <GlassCard tilt={false} className="p-4 sm:p-6">
          <p className="section-title mb-3">Bankroll journey</p>
          <PlayerArea series={p.series} />
        </GlassCard>
      </Reveal>

      <div className="grid gap-5 lg:grid-cols-2">
        <Reveal>
          <GlassCard tilt={false} className="h-full p-4 sm:p-6">
            <p className="section-title mb-3">By month</p>
            <NetBars data={p.byMonth.slice(-12).map((m) => ({ label: m.label, net: m.net }))} />
          </GlassCard>
        </Reveal>
        <Reveal delay={0.05}>
          <GlassCard tilt={false} className="h-full p-4 sm:p-6">
            <p className="section-title mb-3">By weekday</p>
            <NetBars data={p.byWeekday.filter((w) => w.sessions > 0).map((w) => ({ label: w.day, net: w.net }))} />
          </GlassCard>
        </Reveal>
      </div>

      {/* Rivalries */}
      {rivals.length > 0 && (
        <Reveal>
          <GlassCard tilt={false} className="p-4 sm:p-6">
            <p className="section-title mb-4">Rivalries</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {rivals.map(({ o, h }, i) => {
                const up = h!.xAbove > h!.yAbove;
                const even = h!.xAbove === h!.yAbove;
                return (
                  <motion.div key={o.id} initial={{ opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.04 }}>
                    <Link href={`/stats?tab=h2h&a=${p.id}&b=${o.id}`} className="flex items-center gap-3 rounded-xl border border-white/5 bg-black/20 p-3 transition hover:border-gold-500/30">
                      <Avatar name={o.name} color={o.color} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">vs {o.name}</p>
                        <p className="text-[11px] text-white/40">{h!.sessions} nights together</p>
                      </div>
                      <div className="text-right">
                        <p className={`num text-lg font-black ${even ? "text-white/70" : up ? "text-win" : "text-loss"}`}>
                          {h!.xAbove}–{h!.yAbove}
                        </p>
                        <p className="text-[10px] text-white/40">{even ? "dead even" : up ? "owns them" : "gets owned"}</p>
                      </div>
                      <ArrowRight size={14} className="text-white/30" />
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </GlassCard>
        </Reveal>
      )}

      {/* Awards */}
      {awards.length > 0 && (
        <section>
          <p className="section-title mb-3">Trophy cabinet</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {awards.map((a, i) => (
              <AwardCard key={a.key} award={a} index={i} />
            ))}
          </div>
        </section>
      )}

      {/* Recent */}
      <Reveal>
        <GlassCard tilt={false} className="p-4 sm:p-6">
          <p className="section-title mb-3">Recent nights</p>
          <div className="divide-y divide-white/5">
            {recent.map((s) => {
              const e = s.entries.find((x) => x.playerId === p.id)!;
              return (
                <Link key={s.id} href={`/sessions/${s.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm transition hover:bg-white/[0.02]">
                  <div>
                    <p className="font-semibold">{longDate(s.date)}</p>
                    <p className="text-[11px] text-white/40">
                      Finished #{e.rank} of {s.players} · {fmtChips(e.final)} chips{e.addon > 0 ? ` · ${e.rebuys} rebuy` : ""}
                    </p>
                  </div>
                  <Money value={e.net} />
                </Link>
              );
            })}
          </div>
        </GlassCard>
      </Reveal>
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/players" className="inline-flex items-center gap-1 text-sm text-white/50 hover:text-white">
      <ArrowLeft size={16} /> Players
    </Link>
  );
}
