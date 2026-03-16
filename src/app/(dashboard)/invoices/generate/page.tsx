"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useScheme } from "@/hooks/use-scheme";
import { calculateUnitLevy } from "@/lib/levy-calculator";
import { formatZAR } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";

interface LevyConfigRow {
  id: string;
  name: string;
  category: string;
  levy_type: string;
  total_budget: number | null;
  fixed_amount: number | null;
}

interface UnitRow {
  id: string;
  unit_number: string;
  owner_name: string | null;
  pq_value: number;
}

export default function GenerateInvoicesPage() {
  const router = useRouter();
  const { scheme } = useScheme();
  const [configs, setConfigs] = useState<LevyConfigRow[]>([]);
  const [units, setUnits] = useState<UnitRow[]>([]);
  const [periodMonth, setPeriodMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );
  const [dueDate, setDueDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: cfgs } = await supabase
        .from("levy_configs")
        .select("*")
        .eq("scheme_id", scheme.id)
        .eq("is_active", true);
      setConfigs(cfgs || []);

      const { data: u } = await supabase
        .from("units")
        .select("id, unit_number, owner_name, pq_value")
        .eq("scheme_id", scheme.id)
        .order("unit_number");
      setUnits(u || []);
    }
    load();
  }, [scheme.id]);

  useEffect(() => {
    if (periodMonth) {
      setDueDate(`${periodMonth}-01`);
    }
  }, [periodMonth]);

  // Calculate preview: each unit gets all active levy line items
  function getPreview() {
    if (configs.length === 0 || units.length === 0) return [];

    return units.map((unit) => {
      const lineItems = configs.map((config) => {
        const levyConfig = {
          levy_type: config.levy_type as "fixed" | "pq_based",
          total_budget: config.total_budget ? Number(config.total_budget) : null,
          fixed_amount: config.fixed_amount ? Number(config.fixed_amount) : null,
        };
        return {
          name: config.name,
          amount: calculateUnitLevy(levyConfig, {
            id: unit.id,
            unit_number: unit.unit_number,
            pq_value: Number(unit.pq_value),
          }),
        };
      });
      const total = lineItems.reduce((sum, li) => sum + li.amount, 0);
      return {
        unit_id: unit.id,
        unit_number: unit.unit_number,
        owner_name: unit.owner_name || "No owner",
        lineItems,
        total,
      };
    });
  }

  const preview = getPreview();
  const grandTotal = preview.reduce((sum, p) => sum + p.total, 0);

  async function handleGenerate() {
    if (!periodMonth || !dueDate) return;

    setLoading(true);
    setError("");
    setSuccess("");

    const periodStart = `${periodMonth}-01`;
    const lastDay = new Date(
      parseInt(periodMonth.split("-")[0]),
      parseInt(periodMonth.split("-")[1]),
      0
    ).getDate();
    const periodEnd = `${periodMonth}-${lastDay}`;

    const response = await fetch("/api/invoices/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        period_start: periodStart,
        period_end: periodEnd,
        due_date: dueDate,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      setError(data.error || "Failed to generate invoices");
      setLoading(false);
      return;
    }

    setSuccess(
      `Generated ${data.count} invoices across ${data.units} units and ${data.levies} levy rules`
    );
    setLoading(false);
    setTimeout(() => router.push("/invoices"), 1500);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Generate Invoices</h1>
        <p className="text-sm text-muted-foreground">
          Create monthly invoices for all units with all active levy rules
        </p>
      </div>

      {error && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-md bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="period">Period (Month)</Label>
          <Input
            id="period"
            type="month"
            value={periodMonth}
            onChange={(e) => setPeriodMonth(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="due_date">Due Date</Label>
          <Input
            id="due_date"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>
      </div>

      {configs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              Active Levy Rules ({configs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            {configs.map((c) => (
              <div key={c.id} className="flex justify-between">
                <span>
                  {c.name}{" "}
                  <span className="text-muted-foreground">({c.category})</span>
                </span>
                <span className="text-muted-foreground">
                  {c.levy_type === "fixed"
                    ? `Fixed: ${formatZAR(Number(c.fixed_amount))}`
                    : `PQ-based: ${formatZAR(Number(c.total_budget))} budget`}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {preview.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Invoice Preview</span>
              <span className="text-base">
                Grand Total: {formatZAR(grandTotal)}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Unit</TableHead>
                  <TableHead>Owner</TableHead>
                  {configs.map((c) => (
                    <TableHead key={c.id} className="text-right">
                      {c.name}
                    </TableHead>
                  ))}
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {preview.map((item) => (
                  <TableRow key={item.unit_id}>
                    <TableCell className="font-medium">
                      {item.unit_number}
                    </TableCell>
                    <TableCell>{item.owner_name}</TableCell>
                    {item.lineItems.map((li, idx) => (
                      <TableCell key={idx} className="text-right">
                        {formatZAR(li.amount)}
                      </TableCell>
                    ))}
                    <TableCell className="text-right font-semibold">
                      {formatZAR(item.total)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={2} className="font-semibold">
                    Total
                  </TableCell>
                  {configs.map((c, idx) => {
                    const colTotal = preview.reduce(
                      (sum, p) => sum + p.lineItems[idx].amount,
                      0
                    );
                    return (
                      <TableCell
                        key={c.id}
                        className="text-right font-semibold"
                      >
                        {formatZAR(colTotal)}
                      </TableCell>
                    );
                  })}
                  <TableCell className="text-right font-bold">
                    {formatZAR(grandTotal)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </CardContent>
        </Card>
      )}

      <Button
        onClick={handleGenerate}
        disabled={loading || preview.length === 0 || !dueDate}
        className="w-full sm:w-auto"
      >
        {loading
          ? "Generating..."
          : `Generate Invoices for ${preview.length} Units`}
      </Button>
    </div>
  );
}
