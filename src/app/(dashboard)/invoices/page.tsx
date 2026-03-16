import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatZAR, formatDate, formatPeriod } from "@/lib/formatters";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FileText, Eye } from "lucide-react";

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

  const isTrustee = profile.role === "trustee";

  const { data: invoices } = await supabase
    .from("invoices")
    .select("*, units!inner(unit_number, owner_name)")
    .eq("scheme_id", profile.scheme_id)
    .order("period_start", { ascending: false });

  // Group by unit_id + period_start to show one row per invoice
  const invoiceMap = new Map<
    string,
    {
      unit_id: string;
      unit_number: string;
      owner_name: string;
      period_start: string;
      due_date: string;
      total_cents: number;
      line_count: number;
    }
  >();

  for (const inv of invoices || []) {
    const key = `${inv.unit_id}|${inv.period_start}`;
    const existing = invoiceMap.get(key);
    if (existing) {
      existing.total_cents += Number(inv.amount_cents);
      existing.line_count += 1;
    } else {
      invoiceMap.set(key, {
        unit_id: inv.unit_id,
        unit_number: (inv as any).units?.unit_number || "",
        owner_name: (inv as any).units?.owner_name || "-",
        period_start: inv.period_start,
        due_date: inv.due_date,
        total_cents: Number(inv.amount_cents),
        line_count: 1,
      });
    }
  }

  const grouped = Array.from(invoiceMap.values());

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
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {grouped.map((inv) => {
                const period = inv.period_start.slice(0, 7);
                return (
                  <TableRow key={`${inv.unit_id}-${inv.period_start}`}>
                    <TableCell>{formatPeriod(inv.period_start)}</TableCell>
                    <TableCell className="font-medium">
                      {inv.unit_number}
                    </TableCell>
                    <TableCell>{inv.owner_name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {inv.line_count} levy rule{inv.line_count !== 1 ? "s" : ""}
                    </TableCell>
                    <TableCell className="font-semibold">
                      {formatZAR(inv.total_cents)}
                    </TableCell>
                    <TableCell>{formatDate(inv.due_date)}</TableCell>
                    <TableCell>
                      <Link href={`/invoices/${inv.unit_id}/${period}`}>
                        <Button variant="ghost" size="sm">
                          <Eye className="mr-1 h-4 w-4" />
                          View
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
              {grouped.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-center text-muted-foreground"
                  >
                    No invoices yet. Generate invoices to get started.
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
