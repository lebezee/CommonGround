import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatZAR, formatDate, formatPeriod } from "@/lib/formatters";
import { INVOICE_STATUS_LABELS } from "@/lib/constants";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FileText } from "lucide-react";

function statusVariant(status: string) {
  switch (status) {
    case "paid":
      return "default" as const;
    case "overdue":
      return "destructive" as const;
    default:
      return "secondary" as const;
  }
}

export default async function InvoicesPage() {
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

  const { data: invoices } = await supabase
    .from("invoices")
    .select("*, units!inner(unit_number, owner_name), levy_configs!inner(name)")
    .eq("scheme_id", profile.scheme_id)
    .order("period_start", { ascending: false });

  const isTrustee = profile.role === "trustee";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Invoices</h1>
          <p className="text-sm text-muted-foreground">
            View and manage levy invoices
          </p>
        </div>
        {isTrustee && (
          <Link href="/invoices/generate">
            <Button>
              <FileText className="mr-2 h-4 w-4" />
              Generate Invoices
            </Button>
          </Link>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Period</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Levy</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(invoices || []).map((inv: any) => (
                <TableRow key={inv.id}>
                  <TableCell>{formatPeriod(inv.period_start)}</TableCell>
                  <TableCell className="font-medium">
                    {inv.units?.unit_number}
                  </TableCell>
                  <TableCell>{inv.units?.owner_name || "-"}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {inv.levy_configs?.name}
                  </TableCell>
                  <TableCell>{formatZAR(Number(inv.amount_cents))}</TableCell>
                  <TableCell>{formatDate(inv.due_date)}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(inv.status)}>
                      {INVOICE_STATUS_LABELS[inv.status] || inv.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              {(!invoices || invoices.length === 0) && (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-center text-muted-foreground"
                  >
                    No invoices yet. Generate invoices from a levy configuration.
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
