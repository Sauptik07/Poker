import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { GROUP_ID } from "@/lib/data";

export async function GET() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("payments")
    .select("id, from_player_id, to_player_id, amount, note, created_at")
    .eq("group_id", GROUP_ID)
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json((data ?? []).map((p) => ({ ...p, amount: Number(p.amount) })));
}

export async function POST(request: NextRequest) {
  const supabase = createClient();
  try {
    const { from, to, amount, note } = (await request.json()) as {
      from: string;
      to: string;
      amount: number;
      note?: string | null;
    };
    const amt = Math.round(Number(amount) * 100) / 100;
    if (!from || !to || from === to || !(amt > 0)) {
      return NextResponse.json({ error: "from, to and a positive amount are required" }, { status: 400 });
    }
    const { data, error } = await supabase
      .from("payments")
      .insert({ group_id: GROUP_ID, from_player_id: from, to_player_id: to, amount: amt, note: note ?? null })
      .select("id, from_player_id, to_player_id, amount, note, created_at")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ...data, amount: Number(data.amount) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
}
