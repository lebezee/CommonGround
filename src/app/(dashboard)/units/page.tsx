import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { UnitCard } from "@/components/units/unit-card";
import { PQSummary } from "@/components/units/pq-summary";
import { AddUnitDialog } from "@/components/units/add-unit-dialog";
import { formatZAR } from "@/lib/formatters";

export default async function UnitsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("scheme_id, role")
    .eq("id", user.id)
    .single();
  if (!profile) redirect("/login");

  const { data: units } = await supabase
    .from("units")
    .select("*")
    .eq("scheme_id", profile.scheme_id)
    .order("unit_number");

  // Calculate outstanding balance per unit
  const unitsWithBalance = await Promise.all(
    (units || []).map(async (unit) => {
      const { data: invoiceTotal } = await supabase
        .from("invoices")
        .select("amount_cents")
        .eq("unit_id", unit.id)
        .in("status", ["issued", "partially_paid", "overdue"]);

      const { data: paymentTotal } = await supabase
        .from("payments")
        .select("amount_cents")
        .eq("unit_id", unit.id);

      const invoiced = (invoiceTotal || []).reduce(
        (sum, i) => sum + Number(i.amount_cents),
        0
      );
      const paid = (paymentTotal || []).reduce(
        (sum, p) => sum + Number(p.amount_cents),
        0
      );

      return { ...unit, outstanding_cents: invoiced - paid };
    })
  );

  const isTrustee = profile.role === "trustee";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Units</h1>
          <p className="text-sm text-muted-foreground">
            Manage units and their participation quotas
          </p>
        </div>
        {isTrustee && <AddUnitDialog schemeId={profile.scheme_id} />}
      </div>

      <PQSummary units={unitsWithBalance} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {unitsWithBalance.map((unit) => (
          <UnitCard
            key={unit.id}
            unit={unit}
            formatBalance={formatZAR(unit.outstanding_cents)}
          />
        ))}
      </div>

      {(!units || units.length === 0) && (
        <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
          No units yet. Add your first unit to get started.
        </div>
      )}
    </div>
  );
}
