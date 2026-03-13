import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { StatsCard } from "@/components/dashboard/stats-card";
import { ArrearsTable } from "@/components/dashboard/arrears-table";
import { CollectionChart } from "@/components/dashboard/collection-chart";
import { formatZAR } from "@/lib/formatters";
import { DollarSign, TrendingUp, AlertTriangle, Percent } from "lucide-react";

export default async function OverviewPage() {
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

  // If owner, redirect to my-account
  if (profile.role === "owner") {
    redirect("/my-account");
  }

  const schemeId = profile.scheme_id;

  // Current month boundaries
  const now = new Date();
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;

  // Total levies raised this month
  const { data: monthInvoices } = await supabase
    .from("invoices")
    .select("amount_cents")
    .eq("scheme_id", schemeId)
    .gte("period_start", monthStart);

  const totalRaised = (monthInvoices || []).reduce(
    (sum, i) => sum + Number(i.amount_cents),
    0
  );

  // Total collected this month
  const { data: monthPayments } = await supabase
    .from("payments")
    .select("amount_cents")
    .eq("scheme_id", schemeId)
    .gte("payment_date", monthStart);

  const totalCollected = (monthPayments || []).reduce(
    (sum, p) => sum + Number(p.amount_cents),
    0
  );

  // All outstanding invoices
  const { data: outstandingInvoices } = await supabase
    .from("invoices")
    .select("amount_cents")
    .eq("scheme_id", schemeId)
    .in("status", ["issued", "partially_paid", "overdue"]);

  const { data: allPayments } = await supabase
    .from("payments")
    .select("amount_cents")
    .eq("scheme_id", schemeId);

  const totalOutstandingInvoiced = (outstandingInvoices || []).reduce(
    (sum, i) => sum + Number(i.amount_cents),
    0
  );
  const totalPaidAll = (allPayments || []).reduce(
    (sum, p) => sum + Number(p.amount_cents),
    0
  );

  // For outstanding, we need per-unit calculation
  // Units in arrears
  const { data: units } = await supabase
    .from("units")
    .select("id, unit_number, owner_name")
    .eq("scheme_id", schemeId);

  const arrearsData = await Promise.all(
    (units || []).map(async (unit) => {
      const { data: unitInvoices } = await supabase
        .from("invoices")
        .select("amount_cents")
        .eq("unit_id", unit.id)
        .in("status", ["issued", "partially_paid", "overdue"]);

      const { data: unitPayments } = await supabase
        .from("payments")
        .select("amount_cents")
        .eq("unit_id", unit.id);

      const invoiced = (unitInvoices || []).reduce(
        (sum, i) => sum + Number(i.amount_cents),
        0
      );
      const paid = (unitPayments || []).reduce(
        (sum, p) => sum + Number(p.amount_cents),
        0
      );
      const outstanding = invoiced - paid;

      return {
        unit_number: unit.unit_number,
        owner_name: unit.owner_name || "No owner",
        outstanding_cents: outstanding,
      };
    })
  );

  const unitsInArrears = arrearsData
    .filter((u) => u.outstanding_cents > 0)
    .sort((a, b) => b.outstanding_cents - a.outstanding_cents);

  const totalOutstanding = arrearsData.reduce(
    (sum, u) => sum + Math.max(0, u.outstanding_cents),
    0
  );

  const collectionRate =
    totalRaised > 0 ? Math.round((totalCollected / totalRaised) * 100) : 0;

  // Last 6 months of data for chart
  const chartData = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const mStart = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
    const mEnd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-31`;

    const { data: mInv } = await supabase
      .from("invoices")
      .select("amount_cents")
      .eq("scheme_id", schemeId)
      .gte("period_start", mStart)
      .lte("period_start", mEnd);

    const { data: mPay } = await supabase
      .from("payments")
      .select("amount_cents")
      .eq("scheme_id", schemeId)
      .gte("payment_date", mStart)
      .lte("payment_date", mEnd);

    chartData.push({
      month: d.toLocaleDateString("en-ZA", { month: "short" }),
      raised: (mInv || []).reduce(
        (sum, i) => sum + Number(i.amount_cents),
        0
      ) / 100,
      collected: (mPay || []).reduce(
        (sum, p) => sum + Number(p.amount_cents),
        0
      ) / 100,
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Financial overview for the current month
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Levies Raised"
          value={formatZAR(totalRaised)}
          description="This month"
          icon={DollarSign}
        />
        <StatsCard
          title="Collected"
          value={formatZAR(totalCollected)}
          description="This month"
          icon={TrendingUp}
        />
        <StatsCard
          title="Outstanding"
          value={formatZAR(totalOutstanding)}
          description="Total arrears"
          icon={AlertTriangle}
          variant={totalOutstanding > 0 ? "destructive" : "default"}
        />
        <StatsCard
          title="Collection Rate"
          value={`${collectionRate}%`}
          description="This month"
          icon={Percent}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <CollectionChart data={chartData} />
        <ArrearsTable units={unitsInArrears} />
      </div>
    </div>
  );
}
