import { createClient } from "@/lib/supabase/server";

interface LeaderboardRow {
  player_id: string;
  player_name: string;
  total_net: number;
  sessions_played: number;
  avg_net: number;
}

export const revalidate = 0;

export default async function LeaderboardPage() {
  const supabase = createClient();

  const { data: rows } = await supabase
    .from("session_entries")
    .select(`
      player_id,
      net_dollars,
      players!inner(name)
    `);

  if (!rows || rows.length === 0) {
    return (
      <div>
        <h1 className="text-2xl font-bold mb-6">Leaderboard</h1>
        <p className="text-gray-500">No sessions recorded yet. Start a new session to see the leaderboard.</p>
      </div>
    );
  }

  // Aggregate by player
  const playerMap = new Map<
    string,
    { name: string; totalNet: number; sessionIds: Set<string> }
  >();

  for (const row of rows) {
    const playerId = row.player_id;
    const playerName = (row.players as unknown as { name: string }).name;
    const netDollars = Number(row.net_dollars);

    if (!playerMap.has(playerId)) {
      playerMap.set(playerId, {
        name: playerName,
        totalNet: 0,
        sessionIds: new Set(),
      });
    }

    const player = playerMap.get(playerId)!;
    player.totalNet += netDollars;
    // We don't have session_id in our select, so count entries as sessions
  }

  // Also get session counts
  const { data: entriesWithSession } = await supabase
    .from("session_entries")
    .select("player_id, session_id");

  const sessionCountMap = new Map<string, Set<string>>();
  if (entriesWithSession) {
    for (const entry of entriesWithSession) {
      if (!sessionCountMap.has(entry.player_id)) {
        sessionCountMap.set(entry.player_id, new Set());
      }
      sessionCountMap.get(entry.player_id)!.add(entry.session_id);
    }
  }

  const leaderboard: LeaderboardRow[] = Array.from(playerMap.entries())
    .map(([playerId, data]) => {
      const sessionsPlayed = sessionCountMap.get(playerId)?.size ?? 1;
      return {
        player_id: playerId,
        player_name: data.name,
        total_net: Math.round(data.totalNet * 100) / 100,
        sessions_played: sessionsPlayed,
        avg_net: Math.round((data.totalNet / sessionsPlayed) * 100) / 100,
      };
    })
    .sort((a, b) => b.total_net - a.total_net);

  const maxAbsNet = Math.max(
    ...leaderboard.map((r) => Math.abs(r.total_net)),
    1
  );

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Leaderboard</h1>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-800 text-left">
              <th className="py-2 pr-3 w-12">Rank</th>
              <th className="py-2 pr-3">Player</th>
              <th className="py-2 pr-3 text-right">Total P&L</th>
              <th className="py-2 pr-3 hidden sm:table-cell">
                <span className="sr-only">Bar</span>
              </th>
              <th className="py-2 pr-3 text-right">Sessions</th>
              <th className="py-2 text-right">Avg/Session</th>
            </tr>
          </thead>
          <tbody>
            {leaderboard.map((row, idx) => {
              const barWidth = (Math.abs(row.total_net) / maxAbsNet) * 100;
              const isFirst = idx === 0;
              const isLast = idx === leaderboard.length - 1 && leaderboard.length > 1;

              return (
                <tr
                  key={row.player_id}
                  className="border-b border-gray-100 dark:border-gray-900"
                >
                  <td className="py-3 pr-3 font-medium">
                    {isFirst && "👑 "}
                    {isLast && "💀 "}
                    {!isFirst && !isLast && `${idx + 1}`}
                    {(isFirst || isLast) && `${idx + 1}`}
                  </td>
                  <td className="py-3 pr-3 font-medium">{row.player_name}</td>
                  <td
                    className={`py-3 pr-3 text-right font-mono font-medium ${
                      row.total_net >= 0 ? "text-green-600" : "text-red-500"
                    }`}
                  >
                    {row.total_net >= 0 ? "+" : ""}${row.total_net.toFixed(2)}
                  </td>
                  <td className="py-3 pr-3 hidden sm:table-cell w-40">
                    <div className="relative h-4 bg-gray-100 dark:bg-gray-900 rounded overflow-hidden">
                      <div
                        className={`absolute top-0 h-full rounded ${
                          row.total_net >= 0 ? "bg-green-500" : "bg-red-500"
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </td>
                  <td className="py-3 pr-3 text-right">{row.sessions_played}</td>
                  <td
                    className={`py-3 text-right font-mono text-xs ${
                      row.avg_net >= 0 ? "text-green-600" : "text-red-500"
                    }`}
                  >
                    {row.avg_net >= 0 ? "+" : ""}${row.avg_net.toFixed(2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
