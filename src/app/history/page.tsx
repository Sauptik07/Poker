import { createClient } from "@/lib/supabase/server";
import SessionHistoryClient from "@/components/SessionHistoryClient";

export const revalidate = 0;

export default async function HistoryPage() {
  const supabase = createClient();

  const { data: sessions } = await supabase
    .from("sessions")
    .select(
      `
      id,
      date,
      note,
      session_entries (
        player_id,
        buy_in_chips,
        addon_chips,
        final_chips,
        net_dollars,
        players!inner ( name )
      )
    `
    )
    .eq("group_id", "default")
    .order("date", { ascending: false });

  const formatted = (sessions ?? []).map((s) => ({
    id: s.id,
    date: s.date,
    note: s.note,
    entries: ((s.session_entries as unknown[]) ?? []).map((e: unknown) => {
      const entry = e as {
        player_id: string;
        buy_in_chips: number;
        addon_chips: number;
        final_chips: number;
        net_dollars: number;
        players: { name: string };
      };
      return {
        player_name: entry.players.name,
        net_dollars: Number(entry.net_dollars),
        buy_in_chips: entry.buy_in_chips,
        addon_chips: entry.addon_chips,
        final_chips: entry.final_chips,
      };
    }),
  }));

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Session History</h1>
      <SessionHistoryClient initialSessions={formatted} />
    </div>
  );
}
