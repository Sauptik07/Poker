"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, ChevronDown, Crown, PartyPopper, Route, Sparkles, Undo2, Zap } from "lucide-react";
import {
  bankerSettlements,
  computeBalances,
  normalizeBalances,
  optimizeSettlements,
  pairwiseTransferCount,
  toDollars,
  type Transfer,
} from "@/lib/settlements";
import { fmtMoney, longDate } from "@/lib/stats";
import { playerColor } from "@/lib/colors";
import { createClient } from "@/lib/supabase/client";
import type { PaymentRow } from "@/lib/data";
import FlowGraph from "@/components/settle/FlowGraph";
import Avatar from "@/components/ui/Avatar";
import Money from "@/components/ui/Money";
import PageHeader from "@/components/ui/PageHeader";
import Segmented from "@/components/ui/Segmented";
import AnimatedNumber from "@/components/ui/AnimatedNumber";
import { Reveal } from "@/components/ui/Motion";
import { celebrate } from "@/components/ui/confetti";

interface P {
  id: string;
  name: string;
  color: number;
}

type Mode = "optimal" | "banker";

export default function SettleUpClient({
  ledgerReady,
  players,
  entries,
  initialPayments,
  sessions,
}: {
  ledgerReady: boolean;
  players: P[];
  entries: { player_id: string; net_dollars: number; session_id: string }[];
  initialPayments: PaymentRow[];
  sessions: { id: string; date: string; note: string | null; transfers: Transfer[] }[];
}) {
  const router = useRouter();
  const [payments, setPayments] = useState<PaymentRow[]>(initialPayments);
  const [mode, setMode] = useState<Mode>("optimal");
  const [bankerId, setBankerId] = useState<string | null>(null);
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [settlingAll, setSettlingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showSessions, setShowSessions] = useState(false);
  const [justFinished, setJustFinished] = useState(false);

  const byId = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);

  // ---- live sync ----
  useEffect(() => {
    if (!ledgerReady) return;
    const supabase = createClient();
    const refresh = async () => {
      const res = await fetch("/api/payments", { cache: "no-store" });
      if (res.ok) setPayments(await res.json());
    };
    const channel = supabase
      .channel("payments-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "payments" }, refresh)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [ledgerReady]);

  // ---- math ----
  const balances = useMemo(() => normalizeBalances(computeBalances(entries, payments)), [entries, payments]);

  const defaultBanker = useMemo(() => {
    let best: string | null = null;
    let v = -Infinity;
    balances.forEach((c, id) => {
      if (c > v) {
        v = c;
        best = id;
      }
    });
    return best as string | null;
  }, [balances]);

  // Lock the banker when banker mode is chosen so it doesn't jump after each payment.
  useEffect(() => {
    if (mode === "banker" && !bankerId && defaultBanker) setBankerId(defaultBanker);
  }, [mode, bankerId, defaultBanker]);

  const plan: Transfer[] = useMemo(() => {
    if (mode === "banker") return bankerSettlements(balances, bankerId ?? undefined).transfers;
    return optimizeSettlements(balances);
  }, [balances, mode, bankerId]);

  const oldWay = useMemo(() => {
    const bySession = new Map<string, { playerId: string; netDollars: number }[]>();
    for (const e of entries) {
      const l = bySession.get(e.session_id) ?? [];
      l.push({ playerId: e.player_id, netDollars: e.net_dollars });
      bySession.set(e.session_id, l);
    }
    return pairwiseTransferCount(Array.from(bySession.values()), payments);
  }, [entries, payments]);

  const totalOwed = plan.filter((t) => mode === "optimal" || t.to === bankerId).reduce((s, t) => s + t.amount, 0);
  const allSettled = balances.size === 0;

  const balanceList = useMemo(
    () =>
      players
        .map((p) => ({ ...p, balance: toDollars(balances.get(p.id) ?? 0) }))
        .filter((p) => entries.some((e) => e.player_id === p.id))
        .sort((a, b) => b.balance - a.balance),
    [players, balances, entries]
  );
  const flowNodes = balanceList.filter((p) => Math.abs(p.balance) >= 0.005 || p.id === bankerId);
  const maxAbs = Math.max(1, ...balanceList.map((b) => Math.abs(b.balance)));

  // ---- actions ----
  const keyOf = (t: Transfer) => `${t.from}-${t.to}`;

  async function markPaid(t: Transfer) {
    const key = keyOf(t);
    setBusy((s) => new Set(s).add(key));
    setError(null);
    const temp: PaymentRow = {
      id: `temp-${key}-${Date.now()}`,
      from_player_id: t.from,
      to_player_id: t.to,
      amount: t.amount,
      note: null,
      created_at: new Date().toISOString(),
    };
    setPayments((p) => [temp, ...p]);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from: t.from, to: t.to, amount: t.amount }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPayments((p) => p.map((x) => (x.id === temp.id ? data : x)));
      if (plan.length === 1) finish();
    } catch (e) {
      setPayments((p) => p.filter((x) => x.id !== temp.id));
      setError(e instanceof Error ? e.message : "Failed to record payment");
    } finally {
      setBusy((s) => {
        const n = new Set(s);
        n.delete(key);
        return n;
      });
    }
  }

  async function settleAll() {
    setSettlingAll(true);
    setError(null);
    try {
      const res = await fetch("/api/payments/settle-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, bankerId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPayments((p) => [...data.inserted, ...p]);
      finish();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to settle");
    } finally {
      setSettlingAll(false);
    }
  }

  async function undo(id: string) {
    const prev = payments;
    setPayments((p) => p.filter((x) => x.id !== id));
    const res = await fetch(`/api/payments/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setPayments(prev);
      setError("Couldn't undo that payment");
    } else {
      setJustFinished(false);
    }
  }

  function finish() {
    setJustFinished(true);
    celebrate();
    router.refresh();
  }

  if (!ledgerReady) {
    return (
      <div>
        <PageHeader eyebrow="Settle Up" title="One more step" />
        <div className="glass p-6 text-sm text-white/70">
          The new payments ledger isn&apos;t in the database yet. Run <code className="rounded bg-black/40 px-1.5 py-0.5 text-gold-300">supabase db push</code> to apply{" "}
          <code className="text-gold-300">00002_payments_ledger.sql</code>, then reload.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 md:space-y-8">
      <PageHeader
        eyebrow="Settle Up"
        title={
          allSettled ? (
            <span className="text-gold-gradient">All square.</span>
          ) : (
            <>
              <AnimatedNumber value={totalOwed} format="money" className="text-gold-gradient" /> to move
            </>
          )
        }
        subtitle={
          allSettled
            ? "Every debt from every session is paid. Go deal another hand."
            : `Across every unpaid session, consolidated into the fewest possible payments.`
        }
      />

      {error && <div className="rounded-xl border border-loss-400/30 bg-loss-500/10 p-3 text-sm text-loss-400">{error}</div>}

      <AnimatePresence mode="wait">
        {allSettled ? (
          <motion.div
            key="done"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-gold flex flex-col items-center gap-3 py-14 text-center"
          >
            <motion.div animate={{ rotate: [0, -10, 10, -6, 0], scale: [1, 1.15, 1] }} transition={{ duration: 1.2, repeat: justFinished ? 2 : 0 }}>
              <PartyPopper size={56} className="text-gold-400" />
            </motion.div>
            <p className="text-2xl font-black">Nobody owes anybody.</p>
            <p className="text-sm text-white/50">{payments.length} payments recorded all-time.</p>
          </motion.div>
        ) : (
          <motion.div key="plan" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
            {/* Graph */}
            <div className="glass p-4 sm:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <Segmented
                  id="settle-mode"
                  value={mode}
                  onChange={(m) => setMode(m)}
                  options={[
                    { value: "optimal", label: "⚡ Fewest payments" },
                    { value: "banker", label: "🏦 Banker mode" },
                  ]}
                />
                {mode === "banker" && (
                  <select
                    value={bankerId ?? ""}
                    onChange={(e) => setBankerId(e.target.value)}
                    className="input !w-auto !py-1.5 !text-xs"
                  >
                    {balanceList.map((p) => (
                      <option key={p.id} value={p.id}>
                        Banker: {p.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <FlowGraph nodes={flowNodes} transfers={plan} centerId={mode === "banker" ? bankerId : null} />
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2 }}
                className="mt-2 flex items-center justify-center gap-3 rounded-xl border border-gold-500/20 bg-gold-500/[0.06] p-3 text-sm"
              >
                <Zap size={16} className="shrink-0 text-gold-400" />
                {mode === "optimal" ? (
                  <span className="text-white/75">
                    Settling night by night: <b className="text-loss-400 line-through decoration-2">{Math.max(oldWay, plan.length)}</b> payments{" "}
                    <ArrowRight size={12} className="inline" /> now just <b className="text-gold-300">{plan.length}</b>
                  </span>
                ) : (
                  <span className="text-white/75">
                    Everyone deals with <b className="text-gold-300">{bankerId ? byId.get(bankerId)?.name : "the banker"}</b>: losers pay in, winners get paid out.
                  </span>
                )}
              </motion.div>
            </div>

            {/* Payment cards */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="section-title flex items-center gap-1.5">
                  <Route size={14} /> {plan.length} payment{plan.length === 1 ? "" : "s"}
                </p>
                <button onClick={settleAll} disabled={settlingAll || plan.length === 0} className="btn-gold !px-3.5 !py-2 text-xs">
                  <Sparkles size={14} /> {settlingAll ? "Settling…" : "Mark all paid"}
                </button>
              </div>
              <AnimatePresence initial={false}>
                {plan.map((t, i) => {
                  const from = byId.get(t.from);
                  const to = byId.get(t.to);
                  const key = keyOf(t);
                  return (
                    <motion.div
                      key={key}
                      layout
                      initial={{ opacity: 0, x: 40, scale: 0.95 }}
                      animate={{ opacity: 1, x: 0, scale: 1, transition: { delay: i * 0.06, type: "spring", stiffness: 260, damping: 24 } }}
                      exit={{ opacity: 0, x: -80, scale: 0.9, transition: { duration: 0.35 } }}
                      className="glass flex items-center gap-3 p-3.5 sm:p-4"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <Avatar name={from?.name ?? "?"} color={from?.color} size={38} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">
                            {from?.name} <span className="font-normal text-white/40">pays</span> {to?.name}
                          </p>
                          <div className="flex items-center gap-1.5 text-[11px] text-white/40">
                            {t.to === bankerId && mode === "banker" && <Crown size={11} className="text-gold-400" />}
                            <span className="num text-lg font-black text-gold-200">${t.amount.toFixed(2)}</span>
                          </div>
                        </div>
                        <motion.div
                          className="hidden text-gold-400 sm:block"
                          animate={{ x: [0, 5, 0] }}
                          transition={{ duration: 1.4, repeat: Infinity }}
                        >
                          <ArrowRight size={18} />
                        </motion.div>
                        <Avatar name={to?.name ?? "?"} color={to?.color} size={38} className="hidden sm:flex" />
                      </div>
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        onClick={() => markPaid(t)}
                        disabled={busy.has(key) || settlingAll}
                        className="flex shrink-0 items-center gap-1.5 rounded-xl border border-win-400/40 bg-win-500/10 px-3 py-2 text-xs font-bold text-win-400 transition hover:bg-win-500/20 disabled:opacity-40"
                      >
                        <Check size={14} strokeWidth={3} /> Paid
                      </motion.button>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Balances */}
      {balanceList.length > 0 && (
        <Reveal>
          <div className="glass p-4 sm:p-6">
            <p className="section-title mb-4">Outstanding Balances</p>
            <div className="space-y-2.5">
              {balanceList.map((p, i) => {
                const pctW = (Math.abs(p.balance) / maxAbs) * 50;
                return (
                  <motion.div key={p.id} layout className="flex items-center gap-3 text-sm">
                    <span className="flex w-24 shrink-0 items-center gap-2 truncate sm:w-32">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: playerColor(p.color) }} />
                      <span className="truncate">{p.name}</span>
                    </span>
                    <div className="relative h-3 flex-1 rounded-full bg-white/[0.04]">
                      <div className="absolute left-1/2 top-[-3px] h-[18px] w-px bg-white/20" />
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pctW}%` }}
                        transition={{ duration: 0.8, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                        className={`absolute top-0 h-full ${p.balance >= 0 ? "left-1/2 rounded-r-full bg-gradient-to-r from-win-500/60 to-win-400" : "right-1/2 rounded-l-full bg-gradient-to-l from-loss-500/60 to-loss-400"}`}
                      />
                    </div>
                    <Money value={p.balance} className="w-20 text-right text-xs sm:w-24 sm:text-sm" />
                  </motion.div>
                );
              })}
            </div>
            <p className="mt-4 text-[11px] text-white/35">
              Green is owed money, red owes. Balance = every session&apos;s result minus what&apos;s already been paid.
            </p>
          </div>
        </Reveal>
      )}

      {/* Payment history */}
      <Collapsible title={`Payment history (${payments.length})`} open={showHistory} onToggle={() => setShowHistory((v) => !v)}>
        {payments.length === 0 ? (
          <p className="text-sm text-white/40">No payments yet.</p>
        ) : (
          <div className="divide-y divide-white/5">
            <AnimatePresence initial={false}>
              {payments.slice(0, 60).map((p) => (
                <motion.div key={p.id} layout exit={{ opacity: 0, height: 0 }} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate">
                      <b>{byId.get(p.from_player_id)?.name ?? "?"}</b> <span className="text-white/40">→</span>{" "}
                      <b>{byId.get(p.to_player_id)?.name ?? "?"}</b>
                    </p>
                    <p className="text-[11px] text-white/35">
                      {new Date(p.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                      {p.note ? ` · ${p.note}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="num font-semibold text-gold-200">${p.amount.toFixed(2)}</span>
                    {!p.id.startsWith("temp-") && (
                      <button onClick={() => undo(p.id)} className="rounded-lg p-1.5 text-white/40 hover:bg-white/5 hover:text-white" title="Undo">
                        <Undo2 size={14} />
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </Collapsible>

      {/* Per-session reference */}
      <Collapsible title="Night-by-night breakdown (reference)" open={showSessions} onToggle={() => setShowSessions((v) => !v)}>
        <p className="mb-3 text-xs text-white/40">What each night would have looked like if it was settled on its own. You don&apos;t need to pay these. The plan above already covers them.</p>
        <div className="space-y-3">
          {sessions.map((s) => (
            <div key={s.id} className="rounded-xl border border-white/5 bg-black/20 p-3">
              <p className="mb-1.5 text-xs font-semibold text-white/70">
                {longDate(s.date)} {s.note && <span className="text-white/35">· {s.note}</span>}
              </p>
              {s.transfers.length === 0 ? (
                <p className="text-xs text-white/35">Everyone broke even.</p>
              ) : (
                s.transfers.map((t) => (
                  <p key={`${t.from}-${t.to}`} className="flex justify-between text-xs text-white/60">
                    <span>
                      {byId.get(t.from)?.name} → {byId.get(t.to)?.name}
                    </span>
                    <span className="num">{fmtMoney(t.amount, false)}</span>
                  </p>
                ))
              )}
            </div>
          ))}
        </div>
      </Collapsible>
    </div>
  );
}

function Collapsible({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="glass overflow-hidden">
      <button onClick={onToggle} className="flex w-full items-center justify-between p-4 text-left text-sm font-semibold sm:px-6">
        {title}
        <motion.span animate={{ rotate: open ? 180 : 0 }}>
          <ChevronDown size={18} className="text-white/50" />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="px-4 pb-4 sm:px-6">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
