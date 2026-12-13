"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Flame, Snowflake } from "lucide-react";
import { buildStats, filterByPeriod, type Period, type PlayerStats, type RawData } from "@/lib/stats";
import PageHeader from "@/components/ui/PageHeader";
import Segmented from "@/components/ui/Segmented";
import Avatar from "@/components/ui/Avatar";
import Sparkline from "@/components/ui/Sparkline";
import FormDots from "@/components/ui/FormDots";
import EmptyState from "@/components/ui/EmptyState";
import { fmtMoney } from "@/lib/stats";

type SortKey = "net" | "roi" | "winRate" | "avg" | "sessions";
const SORTS: { value: SortKey; label: string }[] = [
  { value: "net", label: "Profit" },
  { value: "roi", label: "ROI" },
  { value: "winRate", label: "Win %" },
  { value: "avg", label: "Avg/night" },
  { value: "sessions", label: "Nights" },
];
const PERIODS: { value: Period; label: string }[] = [
  { value: "all", label: "All-time" },
  { value: "year", label: "This year" },
  { value: "90d", label: "90 days" },
  { value: "30d", label: "30 days" },
];

const score = (p: PlayerStats, k: SortKey) =>
  k === "net" ? p.totalNet : k === "roi" ? p.roi : k === "winRate" ? p.winRate : k === "avg" ? p.avgNet : p.sessions;

function metric(p: PlayerStats, k: SortKey) {
  if (k === "roi") return `${p.roi >= 0 ? "+" : ""}${(p.roi * 100).toFixed(1)}%`;
  if (k === "winRate") return `${Math.round(p.winRate * 100)}%`;
  if (k === "avg") return fmtMoney(p.avgNet);
  if (k === "sessions") return String(p.sessions);
  return fmtMoney(p.totalNet);
}

export default function LeaderboardClient({ data }: { data: RawData }) {
  const [period, setPeriod] = useState<Period>("all");
  const [sort, setSort] = useState<SortKey>("net");
  const allColors = useMemo(() => new Map(buildStats(data).players.map((p) => [p.id, p.color])), [data]);
  const stats = useMemo(() => buildStats(filterByPeriod(data, period)), [data, period]);
  const rows = useMemo(() => [...stats.players].sort((a, b) => score(b, sort) - score(a, sort)), [stats, sort]);
  const maxAbs = Math.max(1, ...rows.map((r) => Math.abs(r.totalNet)));

  return (
    <div>
      <PageHeader eyebrow="Rankings" title="Leaderboard" subtitle={`${stats.group.totalSessions} sessions in range`} />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented id="lb-period" value={period} onChange={setPeriod} options={PERIODS} size="sm" />
        <Segmented id="lb-sort" value={sort} onChange={setSort} options={SORTS} size="sm" />
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No sessions in this window" body="Try a wider time range." cta={null} />
      ) : (
        <div className="space-y-2">
          <AnimatePresence initial={false}>
            {rows.map((p, i) => {
              const color = allColors.get(p.id) ?? p.color;
              const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : null;
              return (
                <motion.div
                  key={p.id}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ layout: { type: "spring", stiffness: 300, damping: 30 }, delay: i * 0.03 }}
                >
                  <Link
                    href={`/players/${p.id}`}
                    className={`group relative flex items-center gap-3 overflow-hidden p-3 transition-colors sm:gap-4 sm:p-4 ${i === 0 ? "glass-gold" : "glass hover:border-white/15"}`}
                  >
                    {/* background P&L bar */}
                    <motion.div
                      className={`absolute inset-y-0 left-0 ${p.totalNet >= 0 ? "bg-win-500/[0.07]" : "bg-loss-500/[0.07]"}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${(Math.abs(p.totalNet) / maxAbs) * 100}%` }}
                      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                    />
                    <span className={`relative w-7 text-center font-black ${medal ? "text-2xl" : "text-lg text-white/40"}`}>{medal ?? i + 1}</span>
                    <Avatar name={p.name} color={color} size={42} className="relative" />
                    <div className="relative min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-bold">{p.name}</p>
                        {p.currentStreak >= 2 && <span className="pill bg-orange-500/15 text-orange-300"><Flame size={11} />{p.currentStreak}</span>}
                        {p.currentStreak <= -2 && <span className="pill bg-sky-500/15 text-sky-300"><Snowflake size={11} />{-p.currentStreak}</span>}
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-[11px] text-white/45">
                        <span>{p.sessions} nights</span>
                        <span className="hidden sm:inline">{p.wins}W–{p.losses}L</span>
                        <span className="hidden sm:block"><FormDots form={p.form} /></span>
                      </div>
                    </div>
                    <div className="relative hidden md:block">
                      <Sparkline values={p.series.map((s) => s.cum)} width={120} height={34} />
                    </div>
                    <div className="relative text-right">
                      <motion.p
                        key={`${sort}-${period}`}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`num text-lg font-black sm:text-xl ${
                          sort === "sessions" ? "text-white" : score(p, sort) >= 0 || sort === "winRate" ? "text-win" : "text-loss"
                        }`}
                      >
                        {metric(p, sort)}
                      </motion.p>
                      {sort !== "net" && <p className={`num text-[11px] ${p.totalNet >= 0 ? "text-win-400/70" : "text-loss-400/70"}`}>{fmtMoney(p.totalNet)}</p>}
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
