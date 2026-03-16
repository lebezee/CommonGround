import React from "react";
import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import { formatZAR, formatDate, formatPeriod } from "@/lib/formatters";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export default async function StatementDetailPage({
  params,
}: {
  params: Promise<{ unitId: string; period: string }>;
}) {
  const { unitId, period } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("scheme_id")
    .eq("id", user.id)
    .single();
  if (!profile) redirect("/login");

  // Fetch scheme with bank details
  const { data: scheme } = await supabase
    .from("schemes")
    .select("*")
    .eq("id", profile.scheme_id)
    .single();
  if (!scheme) redirect("/login");

  // Fetch unit
  const { data: unit } = await supabase
    .from("units")
    .select("*")
    .eq("id", unitId)
    .eq("scheme_id", profile.scheme_id)
    .single();
  if (!unit) notFound();

  // Period is YYYY-MM format
  const periodStart = `${period}-01`;
  const [year, month] = period.split("-").map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  const periodEnd = `${period}-${String(lastDay).padStart(2, "0")}`;

  // Fetch all invoices for this unit in this period (each represents a levy line item)
  const { data: invoices } = await supabase
    .from("invoices")
    .select("*, levy_configs!inner(name, category)")
    .eq("unit_id", unitId)
    .eq("scheme_id", profile.scheme_id)
    .gte("period_start", periodStart)
    .lte("period_start", periodEnd)
    .order("created_at");

  if (!invoices || invoices.length === 0) notFound();

  // Build charges with category info
  const charges = invoices.map((inv) => ({
    name: (inv as any).levy_configs?.name || "Levy",
    category: (inv as any).levy_configs?.category || "Levies",
    amount_cents: Number(inv.amount_cents),
  }));
  const totalCurrentCharges = charges.reduce((sum, c) => sum + c.amount_cents, 0);

  // Group charges by category, preserving insertion order
  const categoryOrder: string[] = [];
  const chargesByCategory = new Map<string, typeof charges>();
  for (const charge of charges) {
    if (!chargesByCategory.has(charge.category)) {
      categoryOrder.push(charge.category);
      chargesByCategory.set(charge.category, []);
    }
    chargesByCategory.get(charge.category)!.push(charge);
  }
  const dueDate = invoices[0].due_date;

  // Calculate opening balance: all invoices BEFORE this period minus all payments BEFORE this period
  const { data: priorInvoices } = await supabase
    .from("invoices")
    .select("amount_cents")
    .eq("unit_id", unitId)
    .eq("scheme_id", profile.scheme_id)
    .lt("period_start", periodStart)
    .in("status", ["issued", "partially_paid", "overdue", "paid"]);

  const totalPriorInvoiced = (priorInvoices || []).reduce(
    (sum, inv) => sum + Number(inv.amount_cents),
    0
  );

  const { data: priorPayments } = await supabase
    .from("payments")
    .select("amount_cents")
    .eq("unit_id", unitId)
    .lt("payment_date", periodStart);

  const totalPriorPaid = (priorPayments || []).reduce(
    (sum, pmt) => sum + Number(pmt.amount_cents),
    0
  );

  const openingBalance = totalPriorInvoiced - totalPriorPaid;

  // Payments received in this period
  const { data: currentPayments } = await supabase
    .from("payments")
    .select("amount_cents")
    .eq("unit_id", unitId)
    .gte("payment_date", periodStart)
    .lte("payment_date", periodEnd);

  const paymentsReceived = (currentPayments || []).reduce(
    (sum, pmt) => sum + Number(pmt.amount_cents),
    0
  );

  const totalAmountDue = openingBalance + totalCurrentCharges - paymentsReceived;

  const bankRef = scheme.bank_reference_prefix
    ? `${scheme.bank_reference_prefix}${unit.unit_number}`
    : `Unit${unit.unit_number}`;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Levy Statement</h1>
        <p className="text-sm text-muted-foreground">
          {formatPeriod(periodStart)}
        </p>
      </div>

      <Card>
        <CardContent className="p-6 font-mono text-sm leading-relaxed">
          {/* Header */}
          <div className="space-y-1">
            <p>
              <span className="text-muted-foreground">Body Corporate:</span>{" "}
              {scheme.name}
            </p>
            <p>
              <span className="text-muted-foreground">Unit:</span>{" "}
              {unit.unit_number}
            </p>
            <p>
              <span className="text-muted-foreground">Owner:</span>{" "}
              {unit.owner_name || "N/A"}
            </p>
            <p>
              <span className="text-muted-foreground">Levy Period:</span>{" "}
              {formatPeriod(periodStart)}
            </p>
          </div>

          <Separator className="my-4" />

          {/* Charges & balance table — 3 columns: label | amount | totals */}
          <table className="w-full">
            <colgroup>
              <col />
              <col className="w-[110px]" />
              <col className="w-[110px]" />
            </colgroup>
            <tbody>
              {/* Category sections */}
              {categoryOrder.map((category, catIdx) => {
                const items = chargesByCategory.get(category)!;
                const categoryTotal = items.reduce(
                  (sum, c) => sum + c.amount_cents,
                  0
                );
                return (
                  <React.Fragment key={category}>
                    {/* Category heading with subtotal in col 3 */}
                    <tr>
                      <td
                        className={`font-semibold pb-1 ${catIdx > 0 ? "pt-4" : ""}`}
                      >
                        {category}
                      </td>
                      <td className={catIdx > 0 ? "pt-4" : ""} />
                      <td
                        className={`pb-1 text-right tabular-nums font-semibold ${catIdx > 0 ? "pt-4" : ""}`}
                      >
                        {categoryOrder.length > 1 && formatZAR(categoryTotal)}
                      </td>
                    </tr>
                    <tr>
                      <td colSpan={3}>
                        <Separator />
                      </td>
                    </tr>
                    {/* Line items — amounts in col 2 */}
                    {items.map((charge, idx) => (
                      <tr key={idx}>
                        <td className="py-0.5 pl-4">{charge.name}</td>
                        <td className="py-0.5 text-right tabular-nums">
                          {formatZAR(charge.amount_cents)}
                        </td>
                        <td />
                      </tr>
                    ))}
                  </React.Fragment>
                );
              })}

              {/* Total current charges — in col 3 */}
              <tr>
                <td colSpan={3} className="pt-3">
                  <Separator />
                </td>
              </tr>
              <tr className="font-semibold">
                <td className="py-1">Total Current Charges</td>
                <td />
                <td className="py-1 text-right tabular-nums">
                  {formatZAR(totalCurrentCharges)}
                </td>
              </tr>

              {/* Spacer */}
              <tr>
                <td colSpan={3} className="pt-3">
                  <Separator />
                </td>
              </tr>

              {/* Balance section — amounts in col 3 */}
              <tr>
                <td className="py-0.5">Opening Balance</td>
                <td />
                <td className="py-0.5 text-right tabular-nums">
                  {formatZAR(openingBalance)}
                </td>
              </tr>
              <tr>
                <td className="py-0.5">Payments Received</td>
                <td />
                <td className="py-0.5 text-right tabular-nums">
                  {paymentsReceived > 0 ? "-" : ""}
                  {formatZAR(paymentsReceived)}
                </td>
              </tr>

              {/* Total amount due — in col 3 */}
              <tr>
                <td colSpan={3} className="pt-1">
                  <Separator />
                </td>
              </tr>
              <tr className="text-base font-bold">
                <td className="py-1">Total Amount Due</td>
                <td />
                <td
                  className={`py-1 text-right tabular-nums ${
                    totalAmountDue > 0 ? "text-destructive" : "text-green-600"
                  }`}
                >
                  {formatZAR(totalAmountDue)}
                </td>
              </tr>
            </tbody>
          </table>

          <Separator className="my-4" />

          {/* Due Date */}
          <p>
            <span className="text-muted-foreground">Due Date:</span>{" "}
            {formatDate(dueDate)}
          </p>

          {/* Bank Details */}
          {scheme.bank_name && (
            <>
              <Separator className="my-4" />
              <p className="font-semibold">Bank Details:</p>
              <div className="mt-1 space-y-1">
                <p>{scheme.bank_name}</p>
                {scheme.bank_account_name && (
                  <p>
                    <span className="text-muted-foreground">Account:</span>{" "}
                    {scheme.bank_account_name}
                  </p>
                )}
                {scheme.bank_account_number && (
                  <p>
                    <span className="text-muted-foreground">Account No:</span>{" "}
                    {scheme.bank_account_number}
                  </p>
                )}
                {scheme.bank_branch_code && (
                  <p>
                    <span className="text-muted-foreground">Branch Code:</span>{" "}
                    {scheme.bank_branch_code}
                  </p>
                )}
                <p>
                  <span className="text-muted-foreground">Reference:</span>{" "}
                  {bankRef}
                </p>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
