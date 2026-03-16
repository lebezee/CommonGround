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

  const { period_start, period_end, due_date } = await request.json();

  if (!period_start || !period_end || !due_date) {
    return NextResponse.json(
      { error: "period_start, period_end, and due_date are required" },
      { status: 400 }
    );
  }

  // Fetch ALL active levy configs for the scheme
  const { data: configs } = await supabase
    .from("levy_configs")
    .select("*")
    .eq("scheme_id", profile.scheme_id)
    .eq("is_active", true)
    .lte("effective_from", period_end);

  if (!configs || configs.length === 0) {
    return NextResponse.json(
      { error: "No active levy configurations found" },
      { status: 400 }
    );
  }

  // Filter out configs that have expired before the period
  const activeConfigs = configs.filter(
    (c) => !c.effective_to || c.effective_to >= period_start
  );

  if (activeConfigs.length === 0) {
    return NextResponse.json(
      { error: "No levy configurations active for this period" },
      { status: 400 }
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

  // Build invoice rows for every unit x every active levy config
  const invoiceRows = [];
  for (const config of activeConfigs) {
    const levyConfig = {
      levy_type: config.levy_type as "fixed" | "pq_based",
      total_budget: config.total_budget ? Number(config.total_budget) : null,
      fixed_amount: config.fixed_amount ? Number(config.fixed_amount) : null,
    };

    for (const unit of units) {
      invoiceRows.push({
        scheme_id: profile.scheme_id,
        unit_id: unit.id,
        levy_config_id: config.id,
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
      });
    }
  }

  const { data: inserted, error: insertError } = await supabase
    .from("invoices")
    .insert(invoiceRows)
    .select();

  if (insertError) {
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
    message: "Statements generated",
    count: inserted?.length || 0,
    units: units.length,
    levies: activeConfigs.length,
  });
}
