import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatZAR, formatDate } from "@/lib/formatters";
import { AddLevyDialog } from "@/components/invoices/add-levy-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function LeviesPage() {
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
  if (!profile || profile.role !== "trustee") redirect("/overview");

  const { data: configs } = await supabase
    .from("levy_configs")
    .select("*")
    .eq("scheme_id", profile.scheme_id)
    .order("effective_from", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Levy Configurations</h1>
          <p className="text-sm text-muted-foreground">
            Set up monthly and special levy rules
          </p>
        </div>
        <AddLevyDialog schemeId={profile.scheme_id} />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Amount / Budget</TableHead>
                <TableHead>Effective From</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(configs || []).map((config) => (
                <TableRow key={config.id}>
                  <TableCell className="font-medium">
                    {config.name}
                    {config.is_special && (
                      <Badge variant="outline" className="ml-2">
                        Special
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {config.category}
                  </TableCell>
                  <TableCell className="capitalize">
                    {config.levy_type === "pq_based" ? "PQ-Based" : "Fixed"}
                  </TableCell>
                  <TableCell>
                    {config.levy_type === "fixed"
                      ? `${formatZAR(Number(config.fixed_amount))} per unit`
                      : `${formatZAR(Number(config.total_budget))} total`}
                  </TableCell>
                  <TableCell>{formatDate(config.effective_from)}</TableCell>
                  <TableCell>
                    <Badge variant={config.is_active ? "default" : "secondary"}>
                      {config.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              {(!configs || configs.length === 0) && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center text-muted-foreground"
                  >
                    No levy configurations yet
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
