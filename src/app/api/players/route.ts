import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { MAX_PLAYERS } from "@/lib/constants";

export async function GET() {
  const supabase = createClient();

  const { data: players, error } = await supabase
    .from("players")
    .select("*")
    .eq("group_id", "default")
    .order("name");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Get session entries for stats
  const playerIds = (players ?? []).map((p) => p.id);
  const entriesByPlayer: Record<string, { count: number; totalNet: number }> = {};

  if (playerIds.length > 0) {
    const { data: entries } = await supabase
      .from("session_entries")
      .select("player_id, session_id, net_dollars")
      .in("player_id", playerIds);

    if (entries) {
      for (const entry of entries) {
        if (!entriesByPlayer[entry.player_id]) {
          entriesByPlayer[entry.player_id] = { count: 0, totalNet: 0 };
        }
        entriesByPlayer[entry.player_id].count++;
        entriesByPlayer[entry.player_id].totalNet += Number(entry.net_dollars);
      }
    }
  }

  const result = (players ?? []).map((p) => ({
    ...p,
    totalSessions: entriesByPlayer[p.id]?.count ?? 0,
    totalNet: Math.round((entriesByPlayer[p.id]?.totalNet ?? 0) * 100) / 100,
    hasEntries: (entriesByPlayer[p.id]?.count ?? 0) > 0,
  }));

  return NextResponse.json(result);
}

export async function POST(request: NextRequest) {
  const supabase = createClient();

  try {
    const { name } = (await request.json()) as { name: string };

    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: "Player name is required" },
        { status: 400 }
      );
    }

    // Check player count
    const { count } = await supabase
      .from("players")
      .select("*", { count: "exact", head: true })
      .eq("group_id", "default");

    if ((count ?? 0) >= MAX_PLAYERS) {
      return NextResponse.json(
        { error: `Maximum of ${MAX_PLAYERS} players allowed` },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("players")
      .insert({ name: name.trim(), group_id: "default" })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "A player with that name already exists" },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }
}
