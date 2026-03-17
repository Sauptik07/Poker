import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { calculateSettlements } from "@/lib/settlements";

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
      return NextResponse.json(
        { error: `Failed to insert entries: ${entriesError.message}` },
        { status: 500 }
      );
    }

    // Calculate and insert settlements
    const playerNets = entries.map((entry) => ({
      playerId: playerIdMap.get(entry.playerName)!,
      netDollars: entry.netDollars,
    }));

    const settlements = calculateSettlements(playerNets);

    if (settlements.length > 0) {
      const settlementRows = settlements.map((s) => ({
        session_id: session.id,
        from_player_id: s.from,
        to_player_id: s.to,
        amount: s.amount,
        is_settled: false,
      }));

      const { error: settlementsError } = await supabase
        .from("settlements")
        .insert(settlementRows);

      if (settlementsError) {
        return NextResponse.json(
          { error: `Failed to insert settlements: ${settlementsError.message}` },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ session_id: session.id });
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }
}
