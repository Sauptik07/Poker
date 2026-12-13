import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchAll, GROUP_ID } from "@/lib/data";
import { bankerSettlements, computeBalances, optimizeSettlements } from "@/lib/settlements";

/**
 * Records the whole current plan as paid. The plan is recomputed server-side
 * from the ledger so a stale client can never double-pay.
 */
export async function POST(request: Request) {
  let mode: "optimal" | "banker" = "optimal";
  let bankerId: string | undefined;
  try {
    const body = (await request.json()) as { mode?: "optimal" | "banker"; bankerId?: string };
    if (body.mode === "banker") mode = "banker";
    bankerId = body.bankerId || undefined;
  } catch {
    // empty body → optimal
  }

  const data = await fetchAll();
  if (!data.ledgerReady) {
    return NextResponse.json({ error: "Payments table missing. Run the 00002 migration." }, { status: 500 });
  }
  const balances = computeBalances(data.entries, data.payments);
  const plan = mode === "banker" ? bankerSettlements(balances, bankerId).transfers : optimizeSettlements(balances);
  if (plan.length === 0) return NextResponse.json({ inserted: [] });

  const supabase = createClient();
  const { data: inserted, error } = await supabase
    .from("payments")
    .insert(
      plan.map((t) => ({
        group_id: GROUP_ID,
        from_player_id: t.from,
        to_player_id: t.to,
        amount: t.amount,
        note: mode === "banker" ? "Settle all (banker)" : "Settle all",
      }))
    )
    .select("id, from_player_id, to_player_id, amount, note, created_at");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ inserted: (inserted ?? []).map((p) => ({ ...p, amount: Number(p.amount) })) });
}
