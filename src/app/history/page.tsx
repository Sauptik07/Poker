import SessionHistoryClient from "@/components/SessionHistoryClient";
import { fetchAll } from "@/lib/data";
import { buildStats } from "@/lib/stats";

export const revalidate = 0;

export default async function HistoryPage() {
  const data = await fetchAll();
  const stats = buildStats(data);
  return <SessionHistoryClient stats={stats} />;
}
