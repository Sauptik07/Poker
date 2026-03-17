"use client";

import { useState } from "react";

interface SettlementRow {
  id: string;
  session_id: string;
  from_player_id: string;
  to_player_id: string;
  amount: number;
  is_settled: boolean;
  sessions: { date: string; note: string | null };
  from_player: { name: string };
  to_player: { name: string };
}

interface SessionGroup {
  sessionId: string;
  date: string;
  note: string | null;
  settlements: SettlementRow[];
}

interface NettedBalance {
  fromId: string;
  toId: string;
  fromName: string;
  toName: string;
  amount: number;
  canonicalKey: string;
}

export default function SettleUpClient({
  settlements: initialSettlements,
}: {
  settlements: SettlementRow[];
}) {
  const [settlements, setSettlements] = useState(initialSettlements);
  const [expandedSessions, setExpandedSessions] = useState<Set<string>>(
    new Set()
  );
  const [updatingIds, setUpdatingIds] = useState<Set<string>>(new Set());
  const [settlingPairs, setSettlingPairs] = useState<Set<string>>(new Set());

  // --- Section A: Cumulative Unsettled Balances (with cross-session netting) ---
  const playerNames = new Map<string, string>();

  for (const s of settlements) {
    playerNames.set(s.from_player_id, s.from_player.name);
    playerNames.set(s.to_player_id, s.to_player.name);
  }

  // Build directional totals per pair
  const directionalTotals = new Map<string, number>();
  for (const s of settlements) {
    if (!s.is_settled) {
      const key = `${s.from_player_id}:${s.to_player_id}`;
      directionalTotals.set(key, (directionalTotals.get(key) ?? 0) + s.amount);
    }
  }

  // Net bidirectionally using canonical keys
  const nettedMap = new Map<string, { fromId: string; toId: string; net: number }>();
  for (const [key, amount] of Array.from(directionalTotals.entries())) {
    const [fromId, toId] = key.split(":");
    const lo = fromId < toId ? fromId : toId;
    const hi = fromId < toId ? toId : fromId;
    const canonicalKey = `${lo}:${hi}`;

    if (!nettedMap.has(canonicalKey)) {
      nettedMap.set(canonicalKey, { fromId: lo, toId: hi, net: 0 });
    }

    const entry = nettedMap.get(canonicalKey)!;
    if (fromId === lo) {
      entry.net += amount; // lo→hi is positive
    } else {
      entry.net -= amount; // hi→lo subtracts
    }
  }

  const cumulativeBalances: NettedBalance[] = Array.from(nettedMap.entries())
    .map(([canonicalKey, { fromId: lo, toId: hi, net }]) => {
      const absNet = Math.round(Math.abs(net) * 100) / 100;
      if (absNet < 0.01) return null;
      // If net > 0, lo owes hi. If net < 0, hi owes lo.
      const fromId = net > 0 ? lo : hi;
      const toId = net > 0 ? hi : lo;
      return {
        fromId,
        toId,
        fromName: playerNames.get(fromId) ?? fromId,
        toName: playerNames.get(toId) ?? toId,
        amount: absNet,
        canonicalKey,
      };
    })
    .filter((b): b is NettedBalance => b !== null)
    .sort((a, b) => b.amount - a.amount);

  // --- Section B: Per-Session Breakdown ---
  const sessionMap = new Map<string, SessionGroup>();
  for (const s of settlements) {
    if (!sessionMap.has(s.session_id)) {
      sessionMap.set(s.session_id, {
        sessionId: s.session_id,
        date: s.sessions.date,
        note: s.sessions.note,
        settlements: [],
      });
    }
    sessionMap.get(s.session_id)!.settlements.push(s);
  }

  const sessionGroups = Array.from(sessionMap.values()).sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  function toggleSession(sessionId: string) {
    setExpandedSessions((prev) => {
      const next = new Set(prev);
      if (next.has(sessionId)) {
        next.delete(sessionId);
      } else {
        next.add(sessionId);
      }
      return next;
    });
  }

  async function batchSettle(player1Id: string, player2Id: string) {
    const lo = player1Id < player2Id ? player1Id : player2Id;
    const hi = player1Id < player2Id ? player2Id : player1Id;
    const pairKey = `${lo}:${hi}`;

    setSettlingPairs((prev) => {
      const next = new Set(prev);
      next.add(pairKey);
      return next;
    });

    // Snapshot affected settlement IDs for precise revert
    const affectedIds = settlements
      .filter(
        (s) =>
          !s.is_settled &&
          ((s.from_player_id === player1Id && s.to_player_id === player2Id) ||
            (s.from_player_id === player2Id && s.to_player_id === player1Id))
      )
      .map((s) => s.id);

    // Optimistic update
    setSettlements((prev) =>
      prev.map((s) =>
        affectedIds.includes(s.id) ? { ...s, is_settled: true } : s
      )
    );

    try {
      const res = await fetch("/api/settlements/batch-settle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player1Id, player2Id }),
      });

      if (!res.ok) {
        // Revert
        setSettlements((prev) =>
          prev.map((s) =>
            affectedIds.includes(s.id) ? { ...s, is_settled: false } : s
          )
        );
      }
    } catch {
      // Revert
      setSettlements((prev) =>
        prev.map((s) =>
          affectedIds.includes(s.id) ? { ...s, is_settled: false } : s
        )
      );
    } finally {
      setSettlingPairs((prev) => {
        const next = new Set(prev);
        next.delete(pairKey);
        return next;
      });
    }
  }

  async function settleAll() {
    for (const b of cumulativeBalances) {
      await batchSettle(b.fromId, b.toId);
    }
  }

  async function markSettled(id: string) {
    setUpdatingIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });

    setSettlements((prev) =>
      prev.map((s) => (s.id === id ? { ...s, is_settled: true } : s))
    );

    try {
      const res = await fetch(`/api/settlements/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_settled: true }),
      });

      if (!res.ok) {
        setSettlements((prev) =>
          prev.map((s) => (s.id === id ? { ...s, is_settled: false } : s))
        );
      }
    } catch {
      setSettlements((prev) =>
        prev.map((s) => (s.id === id ? { ...s, is_settled: false } : s))
      );
    } finally {
      setUpdatingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }

  async function markUnsettled(id: string) {
    setUpdatingIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });

    setSettlements((prev) =>
      prev.map((s) => (s.id === id ? { ...s, is_settled: false } : s))
    );

    try {
      const res = await fetch(`/api/settlements/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_settled: false }),
      });

      if (!res.ok) {
        setSettlements((prev) =>
          prev.map((s) => (s.id === id ? { ...s, is_settled: true } : s))
        );
      }
    } catch {
      setSettlements((prev) =>
        prev.map((s) => (s.id === id ? { ...s, is_settled: true } : s))
      );
    } finally {
      setUpdatingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }

  // --- Section C: Cross-Payout Matrix ---
  const matrixPlayerIds = new Set<string>();
  const matrixData = new Map<string, number>();

  for (const s of settlements) {
    if (!s.is_settled) {
      matrixPlayerIds.add(s.from_player_id);
      matrixPlayerIds.add(s.to_player_id);
      const key = `${s.from_player_id}:${s.to_player_id}`;
      matrixData.set(key, (matrixData.get(key) ?? 0) + s.amount);
    }
  }

  const matrixPlayers = Array.from(matrixPlayerIds).map((id) => ({
    id,
    name: playerNames.get(id) ?? id,
  }));
  matrixPlayers.sort((a, b) => a.name.localeCompare(b.name));

  if (settlements.length === 0) {
    return (
      <p className="text-gray-500">
        No settlements yet. Create a session to see settlements.
      </p>
    );
  }

  const isSettlingAny = settlingPairs.size > 0;

  return (
    <div className="space-y-8">
      {/* Section A: Cumulative Unsettled Balances (Netted) */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Unsettled Balances</h2>
          {cumulativeBalances.length > 0 && (
            <button
              onClick={settleAll}
              disabled={isSettlingAny}
              className="text-xs px-3 py-1.5 rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 transition-colors font-medium"
            >
              {isSettlingAny ? "Settling..." : "Settle All"}
            </button>
          )}
        </div>
        {cumulativeBalances.length === 0 ? (
          <p className="text-gray-500 text-sm">All settled up!</p>
        ) : (
          <div className="space-y-2">
            {cumulativeBalances.map((b) => (
              <div
                key={b.canonicalKey}
                className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-800"
              >
                <div className="text-sm">
                  <span className="text-red-500 font-medium">{b.fromName}</span>
                  {" owes "}
                  <span className="text-green-600 font-medium">
                    {b.toName}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-medium text-sm">
                    ${b.amount.toFixed(2)}
                  </span>
                  <button
                    onClick={() => batchSettle(b.fromId, b.toId)}
                    disabled={settlingPairs.has(b.canonicalKey)}
                    className="text-xs px-2 py-1 rounded bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-800 disabled:opacity-50 transition-colors"
                  >
                    {settlingPairs.has(b.canonicalKey) ? "Settling..." : "Settle"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section B: Per-Session Breakdown */}
      <section>
        <h2 className="text-lg font-semibold mb-3">Per-Session Breakdown</h2>
        <div className="space-y-2">
          {sessionGroups.map((group) => {
            const isExpanded = expandedSessions.has(group.sessionId);
            const unsettledCount = group.settlements.filter(
              (s) => !s.is_settled
            ).length;

            return (
              <div
                key={group.sessionId}
                className="border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden"
              >
                <button
                  onClick={() => toggleSession(group.sessionId)}
                  className="w-full flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors text-left"
                >
                  <div className="text-sm">
                    <span className="font-medium">{group.date}</span>
                    {group.note && (
                      <span className="text-gray-500 ml-2">{group.note}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {unsettledCount > 0 && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300">
                        {unsettledCount} unsettled
                      </span>
                    )}
                    {unsettledCount === 0 && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300">
                        all settled
                      </span>
                    )}
                    <span className="text-gray-400 text-xs">
                      {isExpanded ? "▲" : "▼"}
                    </span>
                  </div>
                </button>
                {isExpanded && (
                  <div className="border-t border-gray-200 dark:border-gray-800 p-3 space-y-2">
                    {group.settlements.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between text-sm"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-red-500">
                            {s.from_player.name}
                          </span>
                          <span className="text-gray-400">→</span>
                          <span className="text-green-600">
                            {s.to_player.name}
                          </span>
                          <span className="font-mono">
                            ${s.amount.toFixed(2)}
                          </span>
                        </div>
                        <div>
                          {s.is_settled ? (
                            <button
                              onClick={() => markUnsettled(s.id)}
                              disabled={updatingIds.has(s.id)}
                              className="text-xs px-2 py-1 rounded bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 hover:bg-green-200 dark:hover:bg-green-800 disabled:opacity-50 transition-colors"
                            >
                              Settled
                            </button>
                          ) : (
                            <button
                              onClick={() => markSettled(s.id)}
                              disabled={updatingIds.has(s.id)}
                              className="text-xs px-2 py-1 rounded bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-800 disabled:opacity-50 transition-colors"
                            >
                              Mark Settled
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Section C: Cross-Payout Matrix */}
      {matrixPlayers.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">
            Cross-Payout Matrix (Unsettled)
          </h2>
          <div className="overflow-x-auto">
            <table className="text-sm border-collapse">
              <thead>
                <tr>
                  <th className="p-2 text-left border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900">
                    From ↓ / To →
                  </th>
                  {matrixPlayers.map((p) => (
                    <th
                      key={p.id}
                      className="p-2 text-center border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900"
                    >
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrixPlayers.map((fromP) => (
                  <tr key={fromP.id}>
                    <td className="p-2 font-medium border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900">
                      {fromP.name}
                    </td>
                    {matrixPlayers.map((toP) => {
                      const key = `${fromP.id}:${toP.id}`;
                      const val = matrixData.get(key);
                      const amount =
                        val !== undefined
                          ? Math.round(val * 100) / 100
                          : 0;
                      const isSelf = fromP.id === toP.id;

                      return (
                        <td
                          key={toP.id}
                          className={`p-2 text-center font-mono border border-gray-200 dark:border-gray-800 ${
                            isSelf
                              ? "bg-gray-100 dark:bg-gray-900"
                              : amount > 0
                                ? "text-red-500"
                                : ""
                          }`}
                        >
                          {isSelf ? "—" : amount > 0 ? `$${amount.toFixed(2)}` : ""}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
