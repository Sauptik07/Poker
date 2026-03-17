import { createClient } from "@/lib/supabase/server";
import PlayerManagement from "@/components/PlayerManagement";

export const revalidate = 0;

export default async function PlayersPage() {
  const supabase = createClient();

  const { data: players } = await supabase
    .from("players")
    .select("*")
    .eq("group_id", "default")
    .order("name");

  // Get session entry stats
  const playerIds = (players ?? []).map((p) => p.id);
  const entriesByPlayer: Record<string, { count: number; totalNet: number }> = {};

  if (playerIds.length > 0) {
    const { data: entries } = await supabase
      .from("session_entries")
      .select("player_id, net_dollars")
      .in("player_id", playerIds);

    if (entries) {
      for (const entry of entries) {
        if (!entriesByPlayer[entry.player_id]) {
          entriesByPlayer[entry.player_id] = { count: 0, totalNet: 0 };
        }
        entriesByPlayer[entry.player_id].count++;
        entriesByPlayer[entry.player_id].totalNet += Number(entry.net_dollars);
      }
    }
  }

  const playersWithStats = (players ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    totalSessions: entriesByPlayer[p.id]?.count ?? 0,
    totalNet: Math.round((entriesByPlayer[p.id]?.totalNet ?? 0) * 100) / 100,
    hasEntries: (entriesByPlayer[p.id]?.count ?? 0) > 0,
  }));

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Players</h1>
      <PlayerManagement initialPlayers={playersWithStats} />
    </div>
  );
}
