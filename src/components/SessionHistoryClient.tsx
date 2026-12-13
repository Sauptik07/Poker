"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Crown, Trash2, ArrowRight } from "lucide-react";
import type { Stats } from "@/lib/stats";
import { fmtChips, longDate, monthLabel } from "@/lib/stats";
import { playerColor } from "@/lib/colors";
import PageHeader from "@/components/ui/PageHeader";
import CalendarHeatmap from "@/components/charts/CalendarHeatmap";
import Avatar from "@/components/ui/Avatar";
import Money from "@/components/ui/Money";
import EmptyState from "@/components/ui/EmptyState";

export default function SessionHistoryClient({ stats }: { stats: Stats }) {
  const router = useRouter();
  const [sessions, setSessions] = useState(stats.sessions);
  const [open, setOpen] = useState<string | null>(stats.sessions[0]?.id ?? null);
  const colorOf = useMemo(() => new Map(stats.players.map((p) => [p.id, p.color])), [stats.players]);

  const grouped = useMemo(() => {
    const m = new Map<string, typeof sessions>();
    for (const s of sessions) {
      const k = s.date.slice(0, 7);
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return Array.from(m.entries());
  }, [sessions]);

  async function remove(id: string, date: string) {
    if (!confirm(`Delete the session from ${longDate(date)}? Its results come out of every stat and balance. Payments already recorded stay.`)) return;
    const original = sessions;
    setSessions((prev) => prev.filter((s) => s.id !== id));
    try {
      const res = await fetch(`/api/sessions/${id}`, { method: "DELETE" });
      if (!res.ok) setSessions(original);
      else router.refresh();
    } catch {
      setSessions(original);
    }
  }

  if (sessions.length === 0) {
    return (
      <div>
        <PageHeader eyebrow="Archive" title="History" />
        <EmptyState title="No sessions yet" body="Every night you log shows up here as a timeline." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Archive" title="History" subtitle={`${sessions.length} nights since ${longDate(stats.group.firstDate!)}`} />

      <div className="glass p-4 sm:p-6">
        <p className="section-title mb-3">Game-night calendar</p>
        <CalendarHeatmap data={stats.heatmap} weeks={30} />
        <p className="mt-2 text-[11px] text-white/35">Brighter gold = bigger pot.</p>
      </div>

      <div className="relative">
        <div className="absolute bottom-0 left-[19px] top-2 w-px bg-gradient-to-b from-gold-500/50 via-white/10 to-transparent sm:left-[23px]" />
        {grouped.map(([month, list]) => (
          <div key={month} className="mb-6">
            <p className="section-title relative mb-3 ml-12 sm:ml-14">{monthLabel(month)}</p>
            <div className="space-y-3">
              <AnimatePresence initial={false}>
                {list.map((s, i) => {
                  const isOpen = open === s.id;
                  const wc = s.winner ? playerColor(colorOf.get(s.winner.playerId) ?? 0) : "#e8c065";
                  return (
                    <motion.div
                      key={s.id}
                      layout
                      initial={{ opacity: 0, x: -20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      exit={{ opacity: 0, x: 60, height: 0 }}
                      transition={{ delay: Math.min(i, 6) * 0.04 }}
                      className="relative flex gap-3 sm:gap-4"
                    >
                      <div className="relative z-10 mt-4 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 bg-ink-950 text-xs font-black sm:h-12 sm:w-12" style={{ borderColor: wc, color: wc, boxShadow: `0 0 14px ${wc}55` }}>
                        #{s.number}
                      </div>
                      <div className="glass min-w-0 flex-1 overflow-hidden">
                        <button onClick={() => setOpen(isOpen ? null : s.id)} className="flex w-full items-center gap-3 p-4 text-left">
                          <div className="min-w-0 flex-1">
                            <p className="font-bold">{longDate(s.date)}</p>
                            <p className="truncate text-xs text-white/45">
                              {s.note ? `${s.note} · ` : ""}
                              {s.players} players · ${s.potDollars.toFixed(0)} pot
                            </p>
                          </div>
                          {s.winner && (
                            <div className="hidden items-center gap-2 sm:flex">
                              <Crown size={14} className="text-gold-400" />
                              <span className="text-sm font-semibold">{s.winner.name}</span>
                              <Money value={s.winner.net} className="text-sm" />
                            </div>
                          )}
                          <motion.span animate={{ rotate: isOpen ? 180 : 0 }}>
                            <ChevronDown size={18} className="text-white/40" />
                          </motion.span>
                        </button>
                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }}>
                              <div className="border-t border-white/5 px-4 pb-4 pt-3">
                                <div className="space-y-2">
                                  {s.entries.map((e, j) => (
                                    <motion.div key={e.playerId} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: j * 0.04 }} className="flex items-center gap-2.5 text-sm">
                                      <span className="num w-4 text-xs text-white/30">{e.rank}</span>
                                      <Avatar name={e.name} color={colorOf.get(e.playerId) ?? 0} size={26} ring={false} />
                                      <span className="flex-1 truncate">{e.name}</span>
                                      <span className="num hidden text-xs text-white/35 sm:inline">
                                        {fmtChips(e.final)} chips{e.addon ? ` · ${e.rebuys}× rebuy` : ""}
                                      </span>
                                      <Money value={e.net} className="w-20 text-right" />
                                    </motion.div>
                                  ))}
                                </div>
                                <div className="mt-4 flex items-center justify-between">
                                  <button onClick={() => remove(s.id, s.date)} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-loss-400/70 hover:bg-loss-500/10 hover:text-loss-400">
                                    <Trash2 size={13} /> Delete
                                  </button>
                                  <Link href={`/sessions/${s.id}`} className="flex items-center gap-1 text-xs font-semibold text-gold-300 hover:text-gold-200">
                                    Full recap <ArrowRight size={14} />
                                  </Link>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
