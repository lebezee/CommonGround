import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatZAR, formatDate, formatPeriod } from "@/lib/formatters";
import { PAYMENT_METHOD_LABELS } from "@/lib/constants";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreditCard } from "lucide-react";

export default async function PaymentsPage() {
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

  const { data: payments } = await supabase
    .from("payments")
    .select(
      "*, units!inner(unit_number, owner_name), invoices!inner(period_start)"
    )
    .eq("scheme_id", profile.scheme_id)
    .order("payment_date", { ascending: false });

  const isTrustee = profile.role === "trustee";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Payments</h1>
          <p className="text-sm text-muted-foreground">
            Track all levy payments received
          </p>
        </div>
        {isTrustee && (
          <Link href="/payments/record">
            <Button>
              <CreditCard className="mr-2 h-4 w-4" />
              Record Payment
            </Button>
          </Link>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Reference</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(payments || []).map((pmt: any) => (
                <TableRow key={pmt.id}>
                  <TableCell>{formatDate(pmt.payment_date)}</TableCell>
                  <TableCell className="font-medium">
                    {pmt.units?.unit_number}
                  </TableCell>
                  <TableCell>{pmt.units?.owner_name || "-"}</TableCell>
                  <TableCell>
                    {formatPeriod(pmt.invoices?.period_start)}
                  </TableCell>
                  <TableCell>{formatZAR(Number(pmt.amount_cents))}</TableCell>
                  <TableCell>
                    {PAYMENT_METHOD_LABELS[pmt.payment_method] ||
                      pmt.payment_method}
                  </TableCell>
                  <TableCell>{pmt.reference || "-"}</TableCell>
                </TableRow>
              ))}
              {(!payments || payments.length === 0) && (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-center text-muted-foreground"
                  >
                    No payments recorded yet
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
