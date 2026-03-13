import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  // Verify the caller is authenticated and is a trustee
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, scheme_id")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "trustee") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const { email, unit_id, full_name } = body;

  if (!email || !unit_id || !full_name) {
    return NextResponse.json(
      { error: "email, unit_id, and full_name are required" },
      { status: 400 }
    );
  }

  // Update the unit with the owner's info
  const { error: unitError } = await supabase
    .from("units")
    .update({ owner_name: full_name, owner_email: email })
    .eq("id", unit_id)
    .eq("scheme_id", profile.scheme_id);

  if (unitError) {
    return NextResponse.json({ error: unitError.message }, { status: 500 });
  }

  // Build the invitation URL
  const baseUrl = request.nextUrl.origin;
  const inviteUrl = `${baseUrl}/accept-invite?scheme=${profile.scheme_id}&unit=${unit_id}&email=${encodeURIComponent(email)}&name=${encodeURIComponent(full_name)}`;

  return NextResponse.json({
    message: "Invitation created",
    invite_url: inviteUrl,
  });
}
