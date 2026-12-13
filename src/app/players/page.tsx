import PlayersClient from "@/components/PlayersClient";
import { fetchAll } from "@/lib/data";
import { buildStats } from "@/lib/stats";

export const revalidate = 0;

export default async function PlayersPage() {
  const data = await fetchAll();
  const stats = buildStats(data);
  const statById = new Map(stats.players.map((p) => [p.id, p]));
  const roster = data.players.map((p, i) => {
    const s = statById.get(p.id);
    return {
      id: p.id,
      name: p.name,
      color: s?.color ?? i,
      totalSessions: s?.sessions ?? 0,
      totalNet: s?.totalNet ?? 0,
      hasEntries: (s?.sessions ?? 0) > 0,
    };
  });
  return <PlayersClient stats={stats} roster={roster} />;
}
