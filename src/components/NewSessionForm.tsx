"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Calendar, Check, Minus, Plus, Sparkles, StickyNote, UserPlus, Wand2, X } from "lucide-react";
import { BUY_IN_CHIPS, CHIP_TO_DOLLAR, MAX_PLAYERS } from "@/lib/constants";
import { fmtChips, fmtMoney } from "@/lib/stats";
import Avatar from "@/components/ui/Avatar";
import PokerChip from "@/components/ui/PokerChip";
import { burst } from "@/components/ui/confetti";

interface Player {
  id: string;
  name: string;
  color: number;
}

interface Entry {
  playerId: string;
  playerName: string;
  color: number;
  buyInChips: number;
  addonChips: number;
  finalChips: string;
}

function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function NewSessionForm({ existingPlayers }: { existingPlayers: Player[] }) {
  const router = useRouter();
  const [date, setDate] = useState(localToday);
  const [note, setNote] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [added, setAdded] = useState<Player[]>([]);
  const [newName, setNewName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [advanced, setAdvanced] = useState<Set<string>>(new Set());

  const allPlayers = useMemo(() => [...existingPlayers, ...added], [existingPlayers, added]);
  const selected = new Set(entries.map((e) => e.playerId));

  function toggle(p: Player) {
    setError("");
    if (selected.has(p.id)) {
      setEntries((prev) => prev.filter((e) => e.playerId !== p.id));
      return;
    }
    if (entries.length >= MAX_PLAYERS) {
      setError(`Max ${MAX_PLAYERS} players per session`);
      return;
    }
    setEntries((prev) => [
      ...prev,
      { playerId: p.id, playerName: p.name, color: p.color, buyInChips: BUY_IN_CHIPS, addonChips: 0, finalChips: "" },
    ]);
  }

  function addNew() {
    const name = newName.trim();
    if (!name) return;
    if (allPlayers.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      setError(`"${name}" is already on the list`);
      return;
    }
    const p = { id: `new-${Date.now()}`, name, color: allPlayers.length };
    setAdded((prev) => [...prev, p]);
    setNewName("");
    toggle(p);
  }

  function update(id: string, patch: Partial<Entry>) {
    setEntries((prev) => prev.map((e) => (e.playerId === id ? { ...e, ...patch } : e)));
  }

  const netOf = (e: Entry) => ((parseInt(e.finalChips) || 0) - e.buyInChips - e.addonChips) * CHIP_TO_DOLLAR;
  const totalIn = entries.reduce((s, e) => s + e.buyInChips + e.addonChips, 0);
  const totalOut = entries.reduce((s, e) => s + (parseInt(e.finalChips) || 0), 0);
  const allFilled = entries.length > 0 && entries.every((e) => e.finalChips !== "");
  const balanced = allFilled && totalIn === totalOut;
  const diff = totalOut - totalIn;
  const missing = entries.filter((e) => e.finalChips === "");
  const canAutofill = missing.length === 1 && totalIn - totalOut >= 0;
  const fill = totalIn ? Math.min(1, totalOut / totalIn) : 0;

  async function submit() {
    if (!balanced || entries.length < 2) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          note: note.trim() || null,
          entries: entries.map((e) => ({
            playerId: e.playerId.startsWith("new-") ? null : e.playerId,
            playerName: e.playerName,
            buyInChips: e.buyInChips,
            addonChips: e.addonChips,
            finalChips: parseInt(e.finalChips),
            netDollars: Math.round(netOf(e) * 100) / 100,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save");
      burst();
      router.push(`/sessions/${data.session_id}?new=1`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Date + note */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label flex items-center gap-1.5"><Calendar size={12} /> Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" />
        </div>
        <div>
          <label className="label flex items-center gap-1.5"><StickyNote size={12} /> Note</label>
          <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Friday night at Sam's" className="input" />
        </div>
      </div>

      {/* Picker */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <label className="label !mb-0">Who&apos;s playing?</label>
          <span className="num text-xs text-white/40">{entries.length}/{MAX_PLAYERS}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {allPlayers.map((p) => {
            const on = selected.has(p.id);
            return (
              <motion.button
                key={p.id}
                layout
                whileTap={{ scale: 0.9 }}
                onClick={() => toggle(p)}
                className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-3.5 text-sm font-semibold transition-colors ${
                  on ? "border-gold-500/60 bg-gold-500/15 text-white shadow-glow" : "border-white/10 bg-white/[0.03] text-white/60 hover:border-white/25"
                }`}
              >
                <Avatar name={p.name} color={p.color} size={28} ring={on} />
                {p.name}
                <AnimatePresence>
                  {on && (
                    <motion.span initial={{ scale: 0, width: 0 }} animate={{ scale: 1, width: "auto" }} exit={{ scale: 0, width: 0 }}>
                      <Check size={14} className="text-gold-300" strokeWidth={3} />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>
        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addNew()}
            placeholder="New face at the table…"
            className="input"
          />
          <button onClick={addNew} disabled={!newName.trim()} className="btn-ghost shrink-0">
            <UserPlus size={16} /> Add
          </button>
        </div>
      </section>

      {/* Entries */}
      <section className="space-y-3">
        <AnimatePresence initial={false}>
          {entries.map((e) => {
            const net = netOf(e);
            const filled = e.finalChips !== "";
            const rebuys = e.addonChips / BUY_IN_CHIPS;
            const isAdv = advanced.has(e.playerId);
            return (
              <motion.div
                key={e.playerId}
                layout
                initial={{ opacity: 0, y: 20, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: -60, height: 0, marginTop: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 28 }}
                className="glass p-4"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={e.playerName} color={e.color} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{e.playerName}</p>
                    <p className="text-[11px] text-white/40">
                      in for {fmtChips(e.buyInChips + e.addonChips)} chips · {fmtMoney((e.buyInChips + e.addonChips) * CHIP_TO_DOLLAR, false)}
                    </p>
                  </div>
                  <AnimatePresence mode="popLayout">
                    {filled && (
                      <motion.span
                        key={Math.sign(Math.round(net * 100))}
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.5, opacity: 0 }}
                        className={`pill num !text-sm ${net > 0 ? "bg-win-500/15 text-win-400" : net < 0 ? "bg-loss-500/15 text-loss-400" : "bg-white/10 text-white/60"}`}
                      >
                        {fmtMoney(net)}
                      </motion.span>
                    )}
                  </AnimatePresence>
                  <button onClick={() => toggle({ id: e.playerId, name: e.playerName, color: e.color })} className="rounded-lg p-1.5 text-white/30 hover:bg-white/5 hover:text-white" aria-label="Remove">
                    <X size={16} />
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-[auto_1fr] items-end gap-3">
                  {/* Rebuy stepper */}
                  <div>
                    <label className="label">Rebuys</label>
                    <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/30 p-1">
                      <motion.button whileTap={{ scale: 0.85 }} onClick={() => update(e.playerId, { addonChips: Math.max(0, e.addonChips - BUY_IN_CHIPS) })} className="rounded-lg p-1.5 text-white/60 hover:bg-white/10" aria-label="Remove rebuy">
                        <Minus size={16} />
                      </motion.button>
                      <motion.span key={e.addonChips} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="num w-8 text-center text-lg font-black">
                        {Number.isInteger(rebuys) ? rebuys : rebuys.toFixed(1)}
                      </motion.span>
                      <motion.button whileTap={{ scale: 0.85, rotate: 90 }} onClick={() => update(e.playerId, { addonChips: e.addonChips + BUY_IN_CHIPS })} className="rounded-lg bg-gold-500/15 p-1.5 text-gold-300 hover:bg-gold-500/25" aria-label="Add rebuy">
                        <Plus size={16} />
                      </motion.button>
                    </div>
                  </div>
                  {/* Final chips */}
                  <div>
                    <label className="label">Final chips</label>
                    <div className="relative">
                      <input
                        type="number"
                        inputMode="numeric"
                        value={e.finalChips}
                        onChange={(ev) => update(e.playerId, { finalChips: ev.target.value.replace(/[^\d]/g, "") })}
                        placeholder="0"
                        className="input num !py-3 !pr-20 !text-xl font-black"
                      />
                      <span className="num pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-white/35">
                        {fmtMoney((parseInt(e.finalChips) || 0) * CHIP_TO_DOLLAR, false)}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() =>
                    setAdvanced((prev) => {
                      const n = new Set(prev);
                      if (n.has(e.playerId)) n.delete(e.playerId);
                      else n.add(e.playerId);
                      return n;
                    })
                  }
                  className="mt-2 text-[11px] text-white/35 hover:text-white/60"
                >
                  {isAdv ? "Hide" : "Custom"} chip amounts
                </button>
                <AnimatePresence>
                  {isAdv && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="grid grid-cols-2 gap-3 overflow-hidden pt-2">
                      <div>
                        <label className="label">Buy-in chips</label>
                        <input type="number" inputMode="numeric" value={e.buyInChips} onChange={(ev) => update(e.playerId, { buyInChips: parseInt(ev.target.value) || 0 })} className="input num" />
                      </div>
                      <div>
                        <label className="label">Add-on chips</label>
                        <input type="number" inputMode="numeric" value={e.addonChips} onChange={(ev) => update(e.playerId, { addonChips: parseInt(ev.target.value) || 0 })} className="input num" />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {entries.length === 0 && (
          <div className="glass flex flex-col items-center gap-3 py-10 text-center text-sm text-white/45">
            <div className="flex -space-x-3">
              <PokerChip size={36} color="#b91c1c" className="animate-float" />
              <PokerChip size={36} color="#1d4ed8" className="animate-float [animation-delay:0.4s]" />
              <PokerChip size={36} color="#d4af37" className="animate-float [animation-delay:0.8s]" />
            </div>
            Pick the players above to deal them in.
          </div>
        )}
      </section>

      {error && <div className="rounded-xl border border-loss-400/30 bg-loss-500/10 p-3 text-sm text-loss-400">{error}</div>}

      {/* Sticky balance bar */}
      {entries.length > 0 && (
        <div className="sticky bottom-24 z-30 md:bottom-4">
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className={`rounded-2xl border p-3 shadow-card backdrop-blur-2xl transition-colors sm:p-4 ${
              balanced ? "border-gold-500/50 bg-ink-950/90 shadow-glow" : "border-white/10 bg-ink-950/90"
            }`}
          >
            <div className="mb-2 flex items-center justify-between gap-2 text-xs">
              <span className="text-white/55">
                Chips counted <b className="num text-white">{fmtChips(totalOut)}</b> / <span className="num">{fmtChips(totalIn)}</span>
              </span>
              <AnimatePresence mode="wait">
                <motion.span
                  key={balanced ? "ok" : allFilled ? "bad" : "wait"}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className={`font-bold ${balanced ? "text-gold-300" : allFilled ? "text-loss-400" : "text-white/40"}`}
                >
                  {balanced ? "✓ Table balances" : allFilled ? `${diff > 0 ? "+" : ""}${fmtChips(diff)} chips off` : `${missing.length} to count`}
                </motion.span>
              </AnimatePresence>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/5">
              <motion.div
                className={`h-full rounded-full ${balanced ? "bg-gradient-to-r from-gold-600 via-gold-300 to-gold-500" : diff > 0 && allFilled ? "bg-loss-400" : "bg-gradient-to-r from-felt-600 to-win-400"}`}
                animate={{ width: `${Math.min(100, fill * 100)}%` }}
                transition={{ type: "spring", stiffness: 120, damping: 20 }}
              />
            </div>
            <div className="mt-3 flex gap-2">
              {canAutofill && (
                <button
                  onClick={() => update(missing[0].playerId, { finalChips: String(totalIn - totalOut) })}
                  className="btn-ghost shrink-0 !px-3 text-xs"
                  title="Give the remaining chips to the last player"
                >
                  <Wand2 size={14} /> {missing[0].playerName}: {fmtChips(totalIn - totalOut)}
                </button>
              )}
              <button onClick={submit} disabled={!balanced || entries.length < 2 || submitting} className="btn-gold flex-1">
                <Sparkles size={16} /> {submitting ? "Dealing…" : entries.length < 2 ? "Need 2+ players" : "Lock it in"}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
