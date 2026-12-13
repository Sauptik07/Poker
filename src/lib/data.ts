import { createClient } from "@/lib/supabase/server";
import type { RawData } from "@/lib/stats";

export const GROUP_ID = "default";

export interface PaymentRow {
  id: string;
  from_player_id: string;
  to_player_id: string;
  amount: number;
  note: string | null;
  created_at: string;
}

export interface AllData extends RawData {
  payments: PaymentRow[];
  /** false when the payments migration has not been applied yet */
  ledgerReady: boolean;
}

/** One round-trip-per-table fetch of everything the app needs. */
export async function fetchAll(): Promise<AllData> {
  const supabase = createClient();

  const [playersRes, sessionsRes, paymentsRes] = await Promise.all([
    supabase.from("players").select("id, name, created_at").eq("group_id", GROUP_ID).order("name"),
    supabase.from("sessions").select("id, date, note, created_at").eq("group_id", GROUP_ID),
    supabase
      .from("payments")
      .select("id, from_player_id, to_player_id, amount, note, created_at")
      .eq("group_id", GROUP_ID)
      .order("created_at", { ascending: false }),
  ]);

  const sessions = sessionsRes.data ?? [];
  const sessionIds = sessions.map((s) => s.id);

  let entries: RawData["entries"] = [];
  if (sessionIds.length > 0) {
    const { data } = await supabase
      .from("session_entries")
      .select("session_id, player_id, buy_in_chips, addon_chips, final_chips, net_dollars")
      .in("session_id", sessionIds);
    entries = (data ?? []).map((e) => ({ ...e, net_dollars: Number(e.net_dollars) }));
  }

  return {
    players: playersRes.data ?? [],
    sessions,
    entries,
    payments: (paymentsRes.data ?? []).map((p) => ({ ...p, amount: Number(p.amount) })),
    ledgerReady: !paymentsRes.error,
  };
}
