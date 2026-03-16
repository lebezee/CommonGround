import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatZAR, formatPeriod } from "@/lib/formatters";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FileText, Eye } from "lucide-react";

export default async function StatementsPage() {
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

  // Get all invoices grouped by unit + period
  const { data: invoices } = await supabase
    .from("invoices")
    .select("*, units!inner(unit_number, owner_name)")
    .eq("scheme_id", profile.scheme_id)
    .order("period_start", { ascending: false });

  // Group by unit_id + period_start to form statements
  const statementMap = new Map<
    string,
    {
      unit_id: string;
      unit_number: string;
      owner_name: string;
      period_start: string;
      due_date: string;
      total_cents: number;
      invoice_count: number;
    }
  >();

  for (const inv of invoices || []) {
    const key = `${inv.unit_id}|${inv.period_start}`;
    const existing = statementMap.get(key);
    if (existing) {
      existing.total_cents += Number(inv.amount_cents);
      existing.invoice_count += 1;
    } else {
      statementMap.set(key, {
        unit_id: inv.unit_id,
        unit_number: (inv as any).units?.unit_number || "",
        owner_name: (inv as any).units?.owner_name || "-",
        period_start: inv.period_start,
        due_date: inv.due_date,
        total_cents: Number(inv.amount_cents),
        invoice_count: 1,
      });
    }
  }

  const statements = Array.from(statementMap.values());

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Statements</h1>
          <p className="text-sm text-muted-foreground">
            Monthly levy statements per unit with all charges
          </p>
        </div>
        {isTrustee && (
          <Link href="/statements/generate">
            <Button>
              <FileText className="mr-2 h-4 w-4" />
              Generate Statements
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
                <TableHead>Charges</TableHead>
                <TableHead>Total</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {statements.map((stmt) => {
                const period = stmt.period_start.slice(0, 7); // YYYY-MM
                return (
                  <TableRow key={`${stmt.unit_id}-${stmt.period_start}`}>
                    <TableCell>{formatPeriod(stmt.period_start)}</TableCell>
                    <TableCell className="font-medium">
                      {stmt.unit_number}
                    </TableCell>
                    <TableCell>{stmt.owner_name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {stmt.invoice_count} line item
                      {stmt.invoice_count !== 1 ? "s" : ""}
                    </TableCell>
                    <TableCell className="font-semibold">
                      {formatZAR(stmt.total_cents)}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/statements/${stmt.unit_id}/${period}`}
                      >
                        <Button variant="ghost" size="sm">
                          <Eye className="mr-1 h-4 w-4" />
                          View
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
              {statements.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center text-muted-foreground"
                  >
                    No statements yet. Generate statements to get started.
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
