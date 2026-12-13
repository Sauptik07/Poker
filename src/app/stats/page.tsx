import StatsClient from "@/components/stats/StatsClient";
import { fetchAll } from "@/lib/data";
import { buildStats } from "@/lib/stats";

export const revalidate = 0;

export default async function StatsPage({ searchParams }: { searchParams: { tab?: string; a?: string; b?: string } }) {
  const data = await fetchAll();
  const stats = buildStats(data);
  return <StatsClient stats={stats} initialTab={searchParams.tab} initialA={searchParams.a} initialB={searchParams.b} />;
}
