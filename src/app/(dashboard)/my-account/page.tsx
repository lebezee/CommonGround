import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatZAR, formatDate, formatPeriod } from "@/lib/formatters";
import { INVOICE_STATUS_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/constants";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function MyAccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*, units(*)")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/login");

  const unitId = profile.unit_id;

  // Get invoices for this unit
  const { data: invoices } = unitId
    ? await supabase
        .from("invoices")
        .select("*")
        .eq("unit_id", unitId)
        .order("period_start", { ascending: false })
    : { data: [] };

  // Get payments for this unit
  const { data: payments } = unitId
    ? await supabase
        .from("payments")
        .select("*, invoices!inner(period_start)")
        .eq("unit_id", unitId)
        .order("payment_date", { ascending: false })
    : { data: [] };

  // Calculate outstanding balance
  const totalInvoiced = (invoices || [])
    .filter((i) => ["issued", "partially_paid", "overdue"].includes(i.status))
    .reduce((sum, i) => sum + Number(i.amount_cents), 0);
  const totalPaid = (payments || []).reduce(
    (sum, p) => sum + Number(p.amount_cents),
    0
  );
  const outstanding = totalInvoiced - totalPaid;

  const unit = profile.units as any;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My Account</h1>
        <p className="text-sm text-muted-foreground">
          {unit?.unit_number || "No unit assigned"} &middot; {profile.full_name}
        </p>
      </div>

      <Card
        className={
          outstanding > 0
            ? "border-destructive/50 bg-destructive/5"
            : "border-green-500/50 bg-green-50"
        }
      >
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">
            Outstanding Balance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p
            className={`text-3xl font-bold ${outstanding > 0 ? "text-destructive" : "text-green-600"}`}
          >
            {formatZAR(Math.max(0, outstanding))}
          </p>
          {outstanding <= 0 && (
            <p className="mt-1 text-sm text-green-600">
              Your account is up to date
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>My Invoices</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Period</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(invoices || []).map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell>{formatPeriod(inv.period_start)}</TableCell>
                  <TableCell>{formatZAR(Number(inv.amount_cents))}</TableCell>
                  <TableCell>{formatDate(inv.due_date)}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        inv.status === "paid"
                          ? "default"
                          : inv.status === "overdue"
                            ? "destructive"
                            : "secondary"
                      }
                    >
                      {INVOICE_STATUS_LABELS[inv.status] || inv.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              {(!invoices || invoices.length === 0) && (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="text-center text-muted-foreground"
                  >
                    No invoices yet
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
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
                    colSpan={5}
                    className="text-center text-muted-foreground"
                  >
                    No payments yet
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
