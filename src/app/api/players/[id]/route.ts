import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createClient();

  try {
    const { name } = (await request.json()) as { name: string };

    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: "Player name is required" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("players")
      .update({ name: name.trim() })
      .eq("id", params.id)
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

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createClient();

  // Check if player has any session entries
  const { count } = await supabase
    .from("session_entries")
    .select("*", { count: "exact", head: true })
    .eq("player_id", params.id);

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      { error: "Cannot delete a player who has participated in sessions" },
      { status: 409 }
    );
  }

  const { error } = await supabase
    .from("players")
    .delete()
    .eq("id", params.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
