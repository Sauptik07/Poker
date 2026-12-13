"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Swords } from "lucide-react";
import type { Stats } from "@/lib/stats";
import { h2hFor, longDate } from "@/lib/stats";
import { playerColor } from "@/lib/colors";
import Avatar from "@/components/ui/Avatar";
import Money from "@/components/ui/Money";
import RadarCompare from "@/components/charts/RadarCompare";
import { GlassCard, Reveal } from "@/components/ui/Motion";

export default function HeadToHeadTab({ stats, initialA, initialB }: { stats: Stats; initialA?: string; initialB?: string }) {
  const ps = stats.players;
  const top = stats.h2h[0];
  const [a, setA] = useState(initialA && ps.some((p) => p.id === initialA) ? initialA : top?.a ?? ps[0]?.id);
  const [b, setB] = useState(initialB && ps.some((p) => p.id === initialB) ? initialB : top?.b ?? ps[1]?.id);
  const pa = ps.find((p) => p.id === a);
  const pb = ps.find((p) => p.id === b);
  const h = a && b && a !== b ? h2hFor(stats.h2h, a, b) : null;

  const shared = useMemo(() => {
    if (!h) return [];
    const ids = new Set(h.sessionIds);
    return stats.sessions
      .filter((s) => ids.has(s.id))
      .map((s) => ({
        id: s.id,
        date: s.date,
        a: s.entries.find((e) => e.playerId === a)!,
        b: s.entries.find((e) => e.playerId === b)!,
      }));
  }, [h, stats.sessions, a, b]);

  if (ps.length < 2) return <p className="text-white/50">Need at least two players for a rivalry.</p>;

  const total = h ? h.xAbove + h.yAbove + h.ties : 0;
  const aPct = total ? (h!.xAbove / total) * 100 : 50;
  const tiePct = total ? (h!.ties / total) * 100 : 0;
  const leader = h ? (h.xAbove > h.yAbove ? pa : h.yAbove > h.xAbove ? pb : null) : null;

  return (
    <div className="space-y-5">
      {/* Picker */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2 sm:gap-4">
        <Picker players={ps} value={a} other={b} onChange={setA} align="left" />
        <motion.div
          key={`${a}-${b}`}
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 14 }}
          className="mt-6 flex h-12 w-12 items-center justify-center rounded-full border-2 border-gold-500/60 bg-ink-950 font-black text-gold-300 shadow-glow"
        >
          VS
        </motion.div>
        <Picker players={ps} value={b} other={a} onChange={setB} align="right" />
      </div>

      <AnimatePresence mode="wait">
        {pa && pb && (
          <motion.div key={`${a}-${b}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
            {!h ? (
              <div className="glass p-8 text-center text-white/50">
                <Swords className="mx-auto mb-2 text-gold-400" />
                {pa.name} and {pb.name} have never sat at the same table.
              </div>
            ) : (
              <>
                <GlassCard gold tilt={false} className="p-5 sm:p-7">
                  <p className="section-title text-center">
                    {h.sessions} night{h.sessions === 1 ? "" : "s"} at the same table
                  </p>
                  <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                    <Side name={pa.name} color={pa.color} wins={h.xAbove} net={h.xNet} align="left" lead={leader?.id === pa.id} />
                    <div className="text-center text-xs text-white/40">{h.ties > 0 ? `${h.ties} tie${h.ties > 1 ? "s" : ""}` : "finished higher"}</div>
                    <Side name={pb.name} color={pb.color} wins={h.yAbove} net={h.yNet} align="right" lead={leader?.id === pb.id} />
                  </div>
                  <div className="mt-5 flex h-4 overflow-hidden rounded-full bg-white/5">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${aPct}%` }}
                      transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
                      style={{ background: playerColor(pa.color) }}
                    />
                    <motion.div initial={{ width: 0 }} animate={{ width: `${tiePct}%` }} transition={{ duration: 1 }} className="bg-white/25" />
                    <motion.div className="flex-1" style={{ background: playerColor(pb.color) }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} />
                  </div>
                  <p className="mt-4 text-center text-sm text-white/70">
                    {Math.abs(h.flow) < 0.01 ? (
                      <>No money has changed hands directly between them.</>
                    ) : (
                      <>
                        Settling night by night, <b>{h.flow > 0 ? pa.name : pb.name}</b> has paid{" "}
                        <b>{h.flow > 0 ? pb.name : pa.name}</b> <Money value={Math.abs(h.flow)} sign={false} className="text-gold-300" /> total.
                      </>
                    )}
                  </p>
                  {leader && (
                    <p className="mt-1 text-center text-xs text-gold-300/80">
                      👑 {leader.name} owns this rivalry
                    </p>
                  )}
                </GlassCard>

                <div className="grid gap-5 lg:grid-cols-2">
                  <GlassCard tilt={false} className="p-4 sm:p-6">
                    <p className="section-title mb-1">Player DNA</p>
                    <p className="mb-2 text-xs text-white/40">Scored against the whole group.</p>
                    <RadarCompare a={pa} b={pb} all={ps} />
                    <div className="flex justify-center gap-4 text-xs">
                      <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: playerColor(pa.color) }} />{pa.name}</span>
                      <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: playerColor(pb.color) }} />{pb.name}</span>
                    </div>
                  </GlassCard>
                  <GlassCard tilt={false} className="p-4 sm:p-6">
                    <p className="section-title mb-3">Shared nights</p>
                    <div className="max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
                      {shared.map((s) => {
                        const aWon = s.a.net > s.b.net;
                        const bWon = s.b.net > s.a.net;
                        return (
                          <Link key={s.id} href={`/sessions/${s.id}`} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-xl bg-black/20 px-3 py-2 text-xs transition hover:bg-black/40">
                            <Money value={s.a.net} className={aWon ? "" : "opacity-50"} />
                            <span className="text-center text-white/40">{longDate(s.date)}</span>
                            <Money value={s.b.net} className={`text-right ${bWon ? "" : "opacity-50"}`} />
                          </Link>
                        );
                      })}
                    </div>
                  </GlassCard>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <Reveal>
        <GlassCard tilt={false} className="p-4 sm:p-6">
          <p className="section-title mb-1">Rivalry matrix</p>
          <p className="mb-4 text-xs text-white/40">How often the row player finished above the column player. Tap a cell to load the matchup.</p>
          <Matrix stats={stats} onPick={(x, y) => { setA(x); setB(y); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
        </GlassCard>
      </Reveal>
    </div>
  );
}

function Picker({
  players,
  value,
  other,
  onChange,
  align,
}: {
  players: Stats["players"];
  value?: string;
  other?: string;
  onChange: (id: string) => void;
  align: "left" | "right";
}) {
  const p = players.find((x) => x.id === value);
  return (
    <div className={`flex flex-col gap-2 ${align === "right" ? "items-end" : "items-start"}`}>
      <div className={`flex items-center gap-2 ${align === "right" ? "flex-row-reverse" : ""}`}>
        {p && <Avatar name={p.name} color={p.color} size={44} />}
        <select value={value} onChange={(e) => onChange(e.target.value)} className="input !w-full max-w-[150px] !py-2 text-sm font-bold">
          {players.map((x) => (
            <option key={x.id} value={x.id} disabled={x.id === other}>
              {x.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

function Side({ name, color, wins, net, align, lead }: { name: string; color: number; wins: number; net: number; align: "left" | "right"; lead: boolean }) {
  return (
    <div className={align === "right" ? "text-right" : ""}>
      <p className="truncate text-sm font-bold" style={{ color: playerColor(color) }}>
        {name} {lead && "👑"}
      </p>
      <motion.p initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", delay: 0.2 }} className="text-5xl font-black sm:text-6xl">
        {wins}
      </motion.p>
      <p className="text-[11px] text-white/45">
        net together <Money value={net} />
      </p>
    </div>
  );
}

function Matrix({ stats, onPick }: { stats: Stats; onPick: (a: string, b: string) => void }) {
  const ps = stats.players;
  return (
    <div className="scrollbar-none overflow-x-auto">
      <table className="border-separate border-spacing-1 text-xs">
        <thead>
          <tr>
            <th />
            {ps.map((p) => (
              <th key={p.id} className="px-1 pb-1 font-semibold text-white/60">
                <div className="mx-auto w-12 truncate" title={p.name}>{p.name}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ps.map((r, ri) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap pr-2 text-right font-semibold text-white/70">{r.name}</td>
              {ps.map((c, ci) => {
                if (r.id === c.id) return <td key={c.id} className="h-10 w-12 rounded-md bg-white/[0.02]" />;
                const h = h2hFor(stats.h2h, r.id, c.id);
                if (!h) return <td key={c.id} className="h-10 w-12 rounded-md bg-white/[0.02] text-center text-white/20">–</td>;
                const decided = h.xAbove + h.yAbove;
                const pct = decided ? h.xAbove / decided : 0.5;
                const bg =
                  pct > 0.5
                    ? `rgba(52,211,153,${0.15 + (pct - 0.5) * 1.3})`
                    : pct < 0.5
                      ? `rgba(251,113,133,${0.15 + (0.5 - pct) * 1.3})`
                      : "rgba(255,255,255,0.08)";
                return (
                  <motion.td
                    key={c.id}
                    initial={{ opacity: 0, scale: 0.6 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: (ri + ci) * 0.03 }}
                    whileHover={{ scale: 1.12 }}
                    onClick={() => onPick(r.id, c.id)}
                    className="h-10 w-12 cursor-pointer rounded-md text-center font-bold"
                    style={{ background: bg }}
                    title={`${r.name} ${h.xAbove}–${h.yAbove} ${c.name}`}
                  >
                    {h.xAbove}-{h.yAbove}
                  </motion.td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
