import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatZAR, formatDate, formatPercentage } from "@/lib/formatters";
import { INVOICE_STATUS_LABELS } from "@/lib/constants";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function UnitDetailPage({
  params,
}: {
  params: Promise<{ unitId: string }>;
}) {
  const { unitId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: unit } = await supabase
    .from("units")
    .select("*")
    .eq("id", unitId)
    .single();

  if (!unit) notFound();

  const { data: invoices } = await supabase
    .from("invoices")
    .select("*")
    .eq("unit_id", unitId)
    .order("period_start", { ascending: false });

  const { data: payments } = await supabase
    .from("payments")
    .select("*")
    .eq("unit_id", unitId)
    .order("payment_date", { ascending: false });

  const totalInvoiced = (invoices || []).reduce(
    (sum, i) => sum + Number(i.amount_cents),
    0
  );
  const totalPaid = (payments || []).reduce(
    (sum, p) => sum + Number(p.amount_cents),
    0
  );
  const outstanding = totalInvoiced - totalPaid;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{unit.unit_number}</h1>
        <p className="text-sm text-muted-foreground">
          {unit.owner_name || "No owner assigned"}
          {unit.owner_email && ` (${unit.owner_email})`}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Floor Area
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{unit.floor_area_m2} m&sup2;</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              PQ Value
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {formatPercentage(Number(unit.pq_value))}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Outstanding
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className={`text-2xl font-bold ${outstanding > 0 ? "text-destructive" : "text-green-600"}`}
            >
              {formatZAR(outstanding)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Invoices</CardTitle>
        </CardHeader>
        <CardContent>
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
                  <TableCell>{formatDate(inv.period_start)}</TableCell>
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
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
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
          <CardTitle>Payments</CardTitle>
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
                  <TableCell className="capitalize">
                    {pmt.payment_method.replace("_", " ")}
                  </TableCell>
                  <TableCell>{pmt.reference || "-"}</TableCell>
                </TableRow>
              ))}
              {(!payments || payments.length === 0) && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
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
