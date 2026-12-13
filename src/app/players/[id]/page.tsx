import { notFound } from "next/navigation";
import PlayerProfile from "@/components/PlayerProfile";
import { fetchAll } from "@/lib/data";
import { buildStats } from "@/lib/stats";
import { computeBalances, normalizeBalances, toDollars } from "@/lib/settlements";

export const revalidate = 0;

export default async function PlayerPage({ params }: { params: { id: string } }) {
  const data = await fetchAll();
  if (!data.players.some((p) => p.id === params.id)) notFound();
  const stats = buildStats(data);
  const balance = data.ledgerReady
    ? toDollars(normalizeBalances(computeBalances(data.entries, data.payments)).get(params.id) ?? 0)
    : null;
  return <PlayerProfile stats={stats} playerId={params.id} name={data.players.find((p) => p.id === params.id)!.name} balance={balance} />;
}
