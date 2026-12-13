import SettleUpClient from "@/components/SettleUpClient";
import { fetchAll } from "@/lib/data";
import { buildStats } from "@/lib/stats";

export const revalidate = 0;

export default async function SettlePage() {
  const data = await fetchAll();
  const stats = buildStats(data);
  const colorOf = new Map(stats.players.map((p) => [p.id, p.color]));

  return (
    <SettleUpClient
      ledgerReady={data.ledgerReady}
      players={data.players.map((p, i) => ({ id: p.id, name: p.name, color: colorOf.get(p.id) ?? i }))}
      entries={data.entries.map((e) => ({ player_id: e.player_id, net_dollars: e.net_dollars, session_id: e.session_id }))}
      initialPayments={data.payments}
      sessions={stats.sessions.map((s) => ({ id: s.id, date: s.date, note: s.note, transfers: s.transfers }))}
    />
  );
}
