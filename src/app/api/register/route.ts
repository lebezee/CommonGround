import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Use service role key to bypass RLS during registration
function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { schemeName, address, numUnits, fullName, email, password } = body;

  if (!schemeName || !fullName || !email || !password) {
    return NextResponse.json(
      { error: "All fields are required" },
      { status: 400 }
    );
  }

  const supabase = createAdminClient();

  // 1. Create the auth user
  const { data: authData, error: authError } =
    await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm so they can log in immediately
    });

  if (authError || !authData.user) {
    return NextResponse.json(
      { error: authError?.message || "Failed to create account" },
      { status: 400 }
    );
  }

  // 2. Create the scheme
  const { data: scheme, error: schemeError } = await supabase
    .from("schemes")
    .insert({
      name: schemeName,
      address: address || null,
      num_units: parseInt(numUnits),
    })
    .select()
    .single();

  if (schemeError || !scheme) {
    // Clean up: delete the auth user since scheme creation failed
    await supabase.auth.admin.deleteUser(authData.user.id);
    return NextResponse.json(
      { error: schemeError?.message || "Failed to create scheme" },
      { status: 500 }
    );
  }

  // 3. Create the trustee profile
  const { error: profileError } = await supabase.from("profiles").insert({
    id: authData.user.id,
    scheme_id: scheme.id,
    full_name: fullName,
    email,
    role: "trustee",
    accepted_at: new Date().toISOString(),
  });

  if (profileError) {
    // Clean up
    await supabase.from("schemes").delete().eq("id", scheme.id);
    await supabase.auth.admin.deleteUser(authData.user.id);
    return NextResponse.json(
      { error: profileError.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ message: "Registration successful" });
}
