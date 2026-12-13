import LeaderboardClient from "@/components/LeaderboardClient";
import { fetchAll } from "@/lib/data";

export const revalidate = 0;

export default async function LeaderboardPage() {
  const { players, sessions, entries } = await fetchAll();
  return <LeaderboardClient data={{ players, sessions, entries }} />;
}
