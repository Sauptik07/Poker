import { notFound } from "next/navigation";
import SessionRecap from "@/components/SessionRecap";
import { fetchAll } from "@/lib/data";
import { buildStats } from "@/lib/stats";

export const revalidate = 0;

export default async function SessionPage({ params, searchParams }: { params: { id: string }; searchParams: { new?: string } }) {
  const data = await fetchAll();
  const stats = buildStats(data);
  const session = stats.sessions.find((s) => s.id === params.id);
  if (!session) notFound();
  return <SessionRecap session={session} stats={stats} isNew={searchParams.new === "1"} />;
}
