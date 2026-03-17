import { createClient } from "@/lib/supabase/server";
import SettleUpClient from "@/components/SettleUpClient";

export const revalidate = 0;

export default async function SettlePage() {
  const supabase = createClient();

  const { data: settlements } = await supabase
    .from("settlements")
    .select(`
      *,
      sessions(date, note),
      from_player:players!settlements_from_player_id_fkey(name),
      to_player:players!settlements_to_player_id_fkey(name)
    `)
    .order("amount", { ascending: false });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Settle Up</h1>
      <SettleUpClient settlements={settlements ?? []} />
    </div>
  );
}
