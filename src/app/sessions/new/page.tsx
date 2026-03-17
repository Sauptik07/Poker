import { createClient } from "@/lib/supabase/server";
import NewSessionForm from "@/components/NewSessionForm";

export default async function NewSessionPage() {
  const supabase = createClient();
  const { data: players } = await supabase
    .from("players")
    .select("*")
    .eq("group_id", "default")
    .order("name");

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">New Session</h1>
      <NewSessionForm existingPlayers={players ?? []} />
    </div>
  );
}
