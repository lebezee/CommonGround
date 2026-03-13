import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { calculateUnitLevy } from "@/lib/levy-calculator";

export async function POST(request: NextRequest) {
  const supabase = await createClient();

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

  const { levy_config_id, period_start, period_end, due_date } =
    await request.json();

  if (!levy_config_id || !period_start || !period_end || !due_date) {
    return NextResponse.json(
      { error: "levy_config_id, period_start, period_end, and due_date are required" },
      { status: 400 }
    );
  }

  // Fetch levy config
  const { data: config } = await supabase
    .from("levy_configs")
    .select("*")
    .eq("id", levy_config_id)
    .eq("scheme_id", profile.scheme_id)
    .single();

  if (!config) {
    return NextResponse.json(
      { error: "Levy configuration not found" },
      { status: 404 }
    );
  }

  // Fetch all units in the scheme
  const { data: units } = await supabase
    .from("units")
    .select("id, unit_number, pq_value")
    .eq("scheme_id", profile.scheme_id);

  if (!units || units.length === 0) {
    return NextResponse.json(
      { error: "No units found in scheme" },
      { status: 400 }
    );
  }

  const levyConfig = {
    levy_type: config.levy_type as "fixed" | "pq_based",
    total_budget: config.total_budget ? Number(config.total_budget) : null,
    fixed_amount: config.fixed_amount ? Number(config.fixed_amount) : null,
  };

  // Build invoice rows
  const invoiceRows = units.map((unit) => ({
    scheme_id: profile.scheme_id,
    unit_id: unit.id,
    levy_config_id,
    period_start,
    period_end,
    amount_cents: calculateUnitLevy(levyConfig, {
      id: unit.id,
      unit_number: unit.unit_number,
      pq_value: Number(unit.pq_value),
    }),
    status: "issued" as const,
    issued_at: new Date().toISOString(),
    due_date,
  }));

  const { data: inserted, error: insertError } = await supabase
    .from("invoices")
    .insert(invoiceRows)
    .select();

  if (insertError) {
    // Handle duplicate key errors gracefully
    if (insertError.code === "23505") {
      return NextResponse.json(
        {
          error:
            "Invoices already exist for some units in this period. Please check the invoices page.",
        },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json({
    message: "Invoices generated",
    count: inserted?.length || 0,
  });
}
