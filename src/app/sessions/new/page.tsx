import NewSessionForm from "@/components/NewSessionForm";
import PageHeader from "@/components/ui/PageHeader";
import { fetchAll } from "@/lib/data";
import { buildStats } from "@/lib/stats";

export const revalidate = 0;

export default async function NewSessionPage() {
  const data = await fetchAll();
  const stats = buildStats(data);
  const colorOf = new Map(stats.players.map((p) => [p.id, p.color]));
  // Most frequent players first so the regulars are one tap away.
  const freq = new Map(stats.players.map((p) => [p.id, p.sessions]));
  const players = [...data.players]
    .sort((a, b) => (freq.get(b.id) ?? 0) - (freq.get(a.id) ?? 0) || a.name.localeCompare(b.name))
    .map((p, i) => ({ id: p.id, name: p.name, color: colorOf.get(p.id) ?? i }));

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader eyebrow="Shuffle up and deal" title="New Session" subtitle="$15 buy-in = 2,250 chips. Enter everyone's final stack and we'll do the maths." />
      <NewSessionForm existingPlayers={players} />
    </div>
  );
}
