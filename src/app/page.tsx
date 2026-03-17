import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const revalidate = 0;

function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4">
      <p className="text-xs text-gray-500 uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
      {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
    </div>
  );
}

export default async function Home() {
  const supabase = createClient();

  // Fetch session entries with player names and session IDs
  const { data: entries } = await supabase
    .from("session_entries")
    .select(`
      player_id,
      session_id,
      net_dollars,
      players!inner(name)
    `);

  // Fetch total session count
  const { count: sessionCount } = await supabase
    .from("sessions")
    .select("id", { count: "exact", head: true });

  const totalSessions = sessionCount ?? 0;
  const hasData = entries && entries.length > 0;

  // Compute per-player stats
  interface PlayerStats {
    name: string;
    totalNet: number;
    sessions: Set<string>;
    bestNight: number;
    worstNight: number;
  }

  const playerMap = new Map<string, PlayerStats>();

  if (hasData) {
    for (const row of entries) {
      const playerId = row.player_id;
      const playerName = (row.players as unknown as { name: string }).name;
      const netDollars = Number(row.net_dollars);

      if (!playerMap.has(playerId)) {
        playerMap.set(playerId, {
          name: playerName,
          totalNet: 0,
          sessions: new Set(),
          bestNight: -Infinity,
          worstNight: Infinity,
        });
      }

      const player = playerMap.get(playerId)!;
      player.totalNet += netDollars;
      player.sessions.add(row.session_id);
      if (netDollars > player.bestNight) player.bestNight = netDollars;
      if (netDollars < player.worstNight) player.worstNight = netDollars;
    }
  }

  const leaderboard = Array.from(playerMap.entries())
    .map(([id, data]) => ({
      id,
      name: data.name,
      totalNet: Math.round(data.totalNet * 100) / 100,
      sessions: data.sessions.size,
      bestNight: Math.round(data.bestNight * 100) / 100,
      worstNight: Math.round(data.worstNight * 100) / 100,
    }))
    .sort((a, b) => b.totalNet - a.totalNet);

  // Group-level stats
  const totalWinnings = leaderboard
    .filter((p) => p.totalNet > 0)
    .reduce((sum, p) => sum + p.totalNet, 0);

  let biggestWin: { name: string; amount: number } | null = null;
  let biggestLoss: { name: string; amount: number } | null = null;

  if (hasData) {
    for (const row of entries) {
      const playerName = (row.players as unknown as { name: string }).name;
      const netDollars = Number(row.net_dollars);
      if (!biggestWin || netDollars > biggestWin.amount) {
        biggestWin = { name: playerName, amount: netDollars };
      }
      if (!biggestLoss || netDollars < biggestLoss.amount) {
        biggestLoss = { name: playerName, amount: netDollars };
      }
    }
  }

  // Empty state
  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-8">
        <h1 className="text-4xl font-bold">Poker Night Tracker</h1>
        <p className="text-gray-600 dark:text-gray-400 text-center max-w-md">
          Track buy-ins, chip counts, and settlements for your poker nights.
          See who&apos;s up and who owes whom.
        </p>
        <Link
          href="/sessions/new"
          className="rounded-lg bg-green-600 text-white px-6 py-3 font-medium hover:bg-green-700 transition-colors"
        >
          Start First Session
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="text-center">
        <h1 className="text-3xl font-bold">Poker Night Tracker</h1>
        <p className="text-gray-500 text-sm mt-1">
          Your group&apos;s all-time stats at a glance
        </p>
      </div>

      {/* Primary action */}
      <div className="flex justify-center">
        <Link
          href="/sessions/new"
          className="rounded-lg bg-green-600 text-white px-6 py-3 font-medium hover:bg-green-700 transition-colors"
        >
          New Session
        </Link>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          label="Sessions Played"
          value={String(totalSessions)}
        />
        <StatCard
          label="Total Winnings"
          value={`$${totalWinnings.toFixed(2)}`}
        />
        <StatCard
          label="Biggest Win"
          value={biggestWin ? `+$${biggestWin.amount.toFixed(2)}` : "—"}
          sub={biggestWin?.name}
        />
        <StatCard
          label="Biggest Loss"
          value={biggestLoss ? `-$${Math.abs(biggestLoss.amount).toFixed(2)}` : "—"}
          sub={biggestLoss?.name}
        />
      </div>

      {/* Compact leaderboard */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Leaderboard</h2>
          <Link
            href="/leaderboard"
            className="text-sm text-green-600 hover:text-green-700 transition-colors"
          >
            View Full Leaderboard
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800 text-left">
                <th className="py-2 pr-3 w-8">#</th>
                <th className="py-2 pr-3">Player</th>
                <th className="py-2 pr-3 text-right">Total P&L</th>
                <th className="py-2 pr-3 text-right">Sessions</th>
                <th className="py-2 pr-3 text-right hidden sm:table-cell">Best Night</th>
                <th className="py-2 text-right hidden sm:table-cell">Worst Night</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((row, idx) => (
                <tr
                  key={row.id}
                  className="border-b border-gray-100 dark:border-gray-900"
                >
                  <td className="py-2.5 pr-3 text-gray-500">{idx + 1}</td>
                  <td className="py-2.5 pr-3 font-medium">{row.name}</td>
                  <td
                    className={`py-2.5 pr-3 text-right font-mono font-medium ${
                      row.totalNet >= 0 ? "text-green-600" : "text-red-500"
                    }`}
                  >
                    {row.totalNet >= 0 ? "+" : ""}${row.totalNet.toFixed(2)}
                  </td>
                  <td className="py-2.5 pr-3 text-right">{row.sessions}</td>
                  <td
                    className={`py-2.5 pr-3 text-right font-mono text-xs hidden sm:table-cell ${
                      row.bestNight >= 0 ? "text-green-600" : "text-red-500"
                    }`}
                  >
                    {row.bestNight >= 0 ? "+" : ""}${row.bestNight.toFixed(2)}
                  </td>
                  <td
                    className={`py-2.5 text-right font-mono text-xs hidden sm:table-cell ${
                      row.worstNight >= 0 ? "text-green-600" : "text-red-500"
                    }`}
                  >
                    {row.worstNight >= 0 ? "+" : ""}${row.worstNight.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Navigation links */}
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/history"
          className="rounded-lg border border-gray-300 dark:border-gray-700 px-5 py-2.5 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors"
        >
          History
        </Link>
        <Link
          href="/players"
          className="rounded-lg border border-gray-300 dark:border-gray-700 px-5 py-2.5 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors"
        >
          Players
        </Link>
        <Link
          href="/settle"
          className="rounded-lg border border-gray-300 dark:border-gray-700 px-5 py-2.5 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors"
        >
          Settle Up
        </Link>
      </div>
    </div>
  );
}
