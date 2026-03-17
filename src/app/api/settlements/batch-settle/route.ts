import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = createClient();

  try {
    const body = await request.json();
    const { player1Id, player2Id } = body as {
      player1Id: string;
      player2Id: string;
    };

    if (!player1Id || !player2Id) {
      return NextResponse.json(
        { error: "player1Id and player2Id are required" },
        { status: 400 }
      );
    }

    // Mark all unsettled settlements between the two players (both directions)
    const { error: error1 } = await supabase
      .from("settlements")
      .update({ is_settled: true })
      .eq("from_player_id", player1Id)
      .eq("to_player_id", player2Id)
      .eq("is_settled", false);

    if (error1) {
      return NextResponse.json(
        { error: `Failed to update settlements: ${error1.message}` },
        { status: 500 }
      );
    }

    const { error: error2 } = await supabase
      .from("settlements")
      .update({ is_settled: true })
      .eq("from_player_id", player2Id)
      .eq("to_player_id", player1Id)
      .eq("is_settled", false);

    if (error2) {
      return NextResponse.json(
        { error: `Failed to update settlements: ${error2.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }
}
