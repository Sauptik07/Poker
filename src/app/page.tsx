import Dashboard from "@/components/Dashboard";
import { fetchAll } from "@/lib/data";
import { computeBalances, optimizeSettlements } from "@/lib/settlements";
import { buildStats } from "@/lib/stats";

export const revalidate = 0;

export default async function Home() {
  const data = await fetchAll();
  const stats = buildStats(data);
  const plan = data.ledgerReady ? optimizeSettlements(computeBalances(data.entries, data.payments)) : [];
  const outstanding = plan.reduce((s, t) => s + t.amount, 0);

  return <Dashboard stats={stats} outstanding={{ count: plan.length, total: outstanding }} />;
}
