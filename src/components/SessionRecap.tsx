"use client";

import Link from "next/link";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Coins, Layers, RefreshCcw, Users, Wallet } from "lucide-react";
import type { SessionSummary, Stats } from "@/lib/stats";
import { fmtChips, longDate, rebuyDecimals } from "@/lib/stats";
import { CHIP_TO_DOLLAR } from "@/lib/constants";
import { playerColor } from "@/lib/colors";
import Podium from "@/components/ui/Podium";
import StatTile from "@/components/ui/StatTile";
import Avatar from "@/components/ui/Avatar";
import Money from "@/components/ui/Money";
import { GlassCard, Reveal, Stagger } from "@/components/ui/Motion";
import { celebrate } from "@/components/ui/confetti";

export default function SessionRecap({ session, stats, isNew }: { session: SessionSummary; stats: Stats; isNew: boolean }) {
  const colorOf = new Map(stats.players.map((p) => [p.id, p.color]));
  const max = Math.max(1, ...session.entries.map((e) => Math.abs(e.net)));
  const nameOf = new Map(session.entries.map((e) => [e.playerId, e.name]));

  useEffect(() => {
    if (isNew) {
      const t = setTimeout(() => celebrate(2600), 500);
      // drop ?new=1 so a refresh doesn't re-fire confetti
      window.history.replaceState(null, "", window.location.pathname);
      return () => clearTimeout(t);
    }
  }, [isNew]);

  return (
    <div className="space-y-6 md:space-y-8">
      <Link href="/history" className="inline-flex items-center gap-1 text-sm text-white/50 hover:text-white">
        <ArrowLeft size={16} /> History
      </Link>

      <div className="text-center">
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="section-title">
          {isNew ? "Session locked in" : `Session #${session.number}`}
        </motion.p>
        <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-2 text-3xl font-black tracking-tight sm:text-5xl">
          {longDate(session.date)}
        </motion.h1>
        {session.note && <p className="mt-1 text-white/50">{session.note}</p>}
      </div>

      <GlassCard gold tilt={false} className="px-3 pb-0 pt-10 sm:px-6">
        <Podium entries={session.entries.map((e) => ({ id: e.playerId, name: e.name, color: colorOf.get(e.playerId) ?? 0, value: e.net }))} />
      </GlassCard>

      <Stagger className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Pot" value={session.potDollars} format="money" tone="gold" gold icon={<Coins size={16} />} sub={`${fmtChips(session.potChips)} chips`} />
        <StatTile label="Money moved" value={session.moneyMoved} format="money" icon={<Wallet size={16} />} />
        <StatTile label="Players" value={session.players} format="int" icon={<Users size={16} />} />
        <StatTile label="Rebuys" value={session.rebuys} format="plain" decimals={rebuyDecimals(session.rebuys)} icon={<RefreshCcw size={16} />} />
      </Stagger>

      <Reveal>
        <GlassCard tilt={false} className="p-4 sm:p-6">
          <p className="section-title mb-4">The results</p>
          <div className="space-y-3">
            {session.entries.map((e, i) => {
              const c = playerColor(colorOf.get(e.playerId) ?? 0);
              return (
                <motion.div key={e.playerId} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07 }}>
                  <Link href={`/players/${e.playerId}`} className="grid grid-cols-[28px_1fr_auto] items-center gap-3 sm:grid-cols-[28px_160px_1fr_auto]">
                    <span className="num text-center text-sm font-black text-white/30">{e.rank}</span>
                    <span className="flex min-w-0 items-center gap-2">
                      <Avatar name={e.name} color={colorOf.get(e.playerId) ?? 0} size={30} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold">{e.name}</span>
                        <span className="block text-[10px] text-white/40">
                          {fmtChips(e.final)} chips{e.addon > 0 ? ` · ${e.rebuys}× rebuy` : ""}
                        </span>
                      </span>
                    </span>
                    <div className="relative col-span-3 row-start-2 h-3 rounded-full bg-white/[0.03] sm:col-span-1 sm:row-start-auto">
                      <div className="absolute left-1/2 top-[-2px] h-4 w-px bg-white/15" />
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${(Math.abs(e.net) / max) * 50}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.9, delay: 0.2 + i * 0.07, ease: [0.22, 1, 0.36, 1] }}
                        className={`absolute top-0 h-full ${e.net >= 0 ? "left-1/2 rounded-r-full" : "right-1/2 rounded-l-full bg-loss-400"}`}
                        style={e.net >= 0 ? { background: c, boxShadow: `0 0 12px ${c}88` } : undefined}
                      />
                    </div>
                    <Money value={e.net} className="text-right" />
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </GlassCard>
      </Reveal>

      <div className="grid gap-5 lg:grid-cols-2">
        <Reveal>
          <GlassCard tilt={false} className="h-full p-4 sm:p-6">
            <p className="section-title mb-1">If settled tonight alone</p>
            <p className="mb-4 text-xs text-white/40">For reference. Settle Up combines this with every other unpaid night.</p>
            {session.transfers.length === 0 ? (
              <p className="text-sm text-white/40">Everyone broke even. Rare.</p>
            ) : (
              <div className="space-y-2">
                {session.transfers.map((t, i) => (
                  <motion.div key={`${t.from}-${t.to}`} initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }} className="flex items-center justify-between rounded-xl bg-black/20 px-3 py-2 text-sm">
                    <span>
                      <b>{nameOf.get(t.from)}</b> <ArrowRight size={12} className="mx-1 inline text-gold-400" /> <b>{nameOf.get(t.to)}</b>
                    </span>
                    <span className="num font-bold text-gold-200">${t.amount.toFixed(2)}</span>
                  </motion.div>
                ))}
              </div>
            )}
            <Link href="/settle" className="btn-gold mt-4 w-full text-sm">
              <Wallet size={16} /> Go to Settle Up
            </Link>
          </GlassCard>
        </Reveal>
        <Reveal delay={0.05}>
          <GlassCard tilt={false} className="h-full p-4 sm:p-6">
            <p className="section-title mb-4">Chip ledger</p>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-wider text-white/35">
                  <th className="pb-2">Player</th>
                  <th className="pb-2 text-right">In</th>
                  <th className="pb-2 text-right">Out</th>
                  <th className="pb-2 text-right">$</th>
                </tr>
              </thead>
              <tbody>
                {session.entries.map((e) => (
                  <tr key={e.playerId} className="border-t border-white/5">
                    <td className="py-2 font-semibold">{e.name}</td>
                    <td className="num py-2 text-right text-white/55">{fmtChips(e.buyIn + e.addon)}</td>
                    <td className="num py-2 text-right">{fmtChips(e.final)}</td>
                    <td className="py-2 text-right"><Money value={e.net} /></td>
                  </tr>
                ))}
                <tr className="border-t border-gold-500/20 text-xs text-white/50">
                  <td className="py-2"><Layers size={12} className="mr-1 inline" />Total</td>
                  <td className="num py-2 text-right">{fmtChips(session.potChips)}</td>
                  <td className="num py-2 text-right">{fmtChips(session.entries.reduce((s, e) => s + e.final, 0))}</td>
                  <td className="num py-2 text-right">${(session.potChips * CHIP_TO_DOLLAR).toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </GlassCard>
        </Reveal>
      </div>
    </div>
  );
}
