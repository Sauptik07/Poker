"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Flame, Snowflake, UserCog } from "lucide-react";
import type { Stats } from "@/lib/stats";
import { playerColor } from "@/lib/colors";
import PageHeader from "@/components/ui/PageHeader";
import Avatar from "@/components/ui/Avatar";
import Sparkline from "@/components/ui/Sparkline";
import FormDots from "@/components/ui/FormDots";
import AnimatedNumber from "@/components/ui/AnimatedNumber";
import { Stagger, fadeUp } from "@/components/ui/Motion";
import PlayerManagement, { type RosterPlayer } from "@/components/PlayerManagement";
import EmptyState from "@/components/ui/EmptyState";

export default function PlayersClient({ stats, roster }: { stats: Stats; roster: RosterPlayer[] }) {
  const [manage, setManage] = useState(stats.players.length === 0);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="The Table" title="Players" subtitle="Tap anyone for their full story." />

      {stats.players.length === 0 ? (
        <EmptyState title="No one has played yet" body="Add players below, or just start a session and add them on the fly." cta={null} />
      ) : (
        <Stagger className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {stats.players.map((p, i) => (
            <motion.div key={p.id} variants={fadeUp} whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }}>
              <Link href={`/players/${p.id}`} className="glass group relative block overflow-hidden p-4 transition-colors hover:border-white/15 sm:p-5">
                <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-30 blur-3xl transition-opacity group-hover:opacity-60" style={{ background: playerColor(p.color) }} />
                <div className="relative flex items-center gap-3">
                  <Avatar name={p.name} color={p.color} size={52} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-lg font-black">{p.name}</p>
                      {p.currentStreak >= 2 && (
                        <span className="pill bg-orange-500/15 text-orange-300"><Flame size={11} />{p.currentStreak}</span>
                      )}
                      {p.currentStreak <= -2 && (
                        <span className="pill bg-sky-500/15 text-sky-300"><Snowflake size={11} />{-p.currentStreak}</span>
                      )}
                    </div>
                    <p className="text-xs text-white/45">
                      #{i + 1} · {p.sessions} nights · {Math.round(p.winRate * 100)}% wins
                    </p>
                  </div>
                  <p className={`text-xl font-black ${p.totalNet >= 0 ? "text-win" : "text-loss"}`}>
                    <AnimatedNumber value={p.totalNet} format="signed" />
                  </p>
                </div>
                <div className="relative mt-4 flex items-end justify-between">
                  <FormDots form={p.form} />
                  <Sparkline values={p.series.map((s) => s.cum)} width={120} height={32} />
                </div>
              </Link>
            </motion.div>
          ))}
        </Stagger>
      )}

      <div className="glass overflow-hidden">
        <button onClick={() => setManage((v) => !v)} className="flex w-full items-center justify-between p-4 text-left text-sm font-semibold sm:px-6">
          <span className="flex items-center gap-2"><UserCog size={16} className="text-gold-400" /> Manage roster</span>
          <motion.span animate={{ rotate: manage ? 180 : 0 }}><ChevronDown size={18} className="text-white/50" /></motion.span>
        </button>
        <AnimatePresence initial={false}>
          {manage && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
              <div className="px-4 pb-5 sm:px-6">
                <PlayerManagement initialPlayers={roster} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
