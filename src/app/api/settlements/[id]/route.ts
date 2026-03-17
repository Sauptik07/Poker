import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createClient();

  try {
    const body = await request.json();
    const { is_settled } = body as { is_settled: boolean };

    if (typeof is_settled !== "boolean") {
      return NextResponse.json(
        { error: "is_settled must be a boolean" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("settlements")
      .update({ is_settled })
      .eq("id", params.id)
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { error: `Failed to update settlement: ${error.message}` },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "Settlement not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }
}
