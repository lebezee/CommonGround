import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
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

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ invoiceId: string }>;
}) {
  const { invoiceId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: invoice } = await supabase
    .from("invoices")
    .select("*, units!inner(unit_number, owner_name), levy_configs!inner(name)")
    .eq("id", invoiceId)
    .single();

  if (!invoice) notFound();

  const { data: payments } = await supabase
    .from("payments")
    .select("*")
    .eq("invoice_id", invoiceId)
    .order("payment_date", { ascending: false });

  const totalPaid = (payments || []).reduce(
    (sum, p) => sum + Number(p.amount_cents),
    0
  );
  const remaining = Number(invoice.amount_cents) - totalPaid;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          Invoice - {(invoice as any).units?.unit_number}
        </h1>
        <p className="text-sm text-muted-foreground">
          {formatPeriod(invoice.period_start)} &middot;{" "}
          {(invoice as any).levy_configs?.name}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Amount
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {formatZAR(Number(invoice.amount_cents))}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Paid
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">
              {formatZAR(totalPaid)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Remaining
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className={`text-2xl font-bold ${remaining > 0 ? "text-destructive" : "text-green-600"}`}
            >
              {formatZAR(remaining)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Badge
              variant={
                invoice.status === "paid"
                  ? "default"
                  : invoice.status === "overdue"
                    ? "destructive"
                    : "secondary"
              }
              className="text-base"
            >
              {INVOICE_STATUS_LABELS[invoice.status] || invoice.status}
            </Badge>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Reference</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(payments || []).map((pmt) => (
                <TableRow key={pmt.id}>
                  <TableCell>{formatDate(pmt.payment_date)}</TableCell>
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
                    colSpan={4}
                    className="text-center text-muted-foreground"
                  >
                    No payments recorded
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
