import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { CHIP_TO_DOLLAR } from "@/lib/constants";

interface EntryPayload {
  playerId: string | null;
  playerName: string;
  buyInChips: number;
  addonChips: number;
  finalChips: number;
  netDollars: number;
}

export async function POST(request: NextRequest) {
  const supabase = createClient();

  try {
    const body = await request.json();
    const { date, note, entries } = body as {
      date: string;
      note: string | null;
      entries: EntryPayload[];
    };

    if (!entries || entries.length === 0) {
      return NextResponse.json(
        { error: "At least one player entry is required" },
        { status: 400 }
      );
    }

    // Never trust client maths: recompute nets from chips and check the table balances.
    for (const e of entries) {
      e.buyInChips = Math.max(0, Math.round(Number(e.buyInChips) || 0));
      e.addonChips = Math.max(0, Math.round(Number(e.addonChips) || 0));
      e.finalChips = Math.max(0, Math.round(Number(e.finalChips) || 0));
      e.netDollars =
        Math.round((e.finalChips - e.buyInChips - e.addonChips) * CHIP_TO_DOLLAR * 100) / 100;
    }
    const chipsIn = entries.reduce((s, e) => s + e.buyInChips + e.addonChips, 0);
    const chipsOut = entries.reduce((s, e) => s + e.finalChips, 0);
    if (chipsIn !== chipsOut) {
      return NextResponse.json(
        { error: `Chips don't balance: ${chipsOut} counted vs ${chipsIn} bought in` },
        { status: 400 }
      );
    }

    // Create new players if needed
    const playerIdMap = new Map<string, string>();
    for (const entry of entries) {
      if (entry.playerId) {
        playerIdMap.set(entry.playerName, entry.playerId);
      } else {
        // Insert new player
        const { data: newPlayer, error: playerError } = await supabase
          .from("players")
          .insert({ name: entry.playerName, group_id: "default" })
          .select("id")
          .single();

        if (playerError) {
          return NextResponse.json(
            { error: `Failed to create player "${entry.playerName}": ${playerError.message}` },
            { status: 500 }
          );
        }
        playerIdMap.set(entry.playerName, newPlayer.id);
      }
    }

    // Create session
    const { data: session, error: sessionError } = await supabase
      .from("sessions")
      .insert({ date, note, group_id: "default" })
      .select("id")
      .single();

    if (sessionError) {
      return NextResponse.json(
        { error: `Failed to create session: ${sessionError.message}` },
        { status: 500 }
      );
    }

    // Insert session entries
    const sessionEntries = entries.map((entry) => ({
      session_id: session.id,
      player_id: playerIdMap.get(entry.playerName)!,
      buy_in_chips: entry.buyInChips,
      addon_chips: entry.addonChips,
      final_chips: entry.finalChips,
      net_dollars: entry.netDollars,
    }));

    const { error: entriesError } = await supabase
      .from("session_entries")
      .insert(sessionEntries);

    if (entriesError) {
      await supabase.from("sessions").delete().eq("id", session.id);
      return NextResponse.json(
        { error: `Failed to insert entries: ${entriesError.message}` },
        { status: 500 }
      );
    }

    // Settlements are no longer stored per session: balances are derived from
    // session_entries + payments and settled via /settle (see lib/settlements.ts).

    return NextResponse.json({ session_id: session.id });
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }
}
