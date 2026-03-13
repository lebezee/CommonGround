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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function GenerateInvoicesPage() {
  const router = useRouter();
  const { scheme } = useScheme();
  const [configs, setConfigs] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [selectedConfig, setSelectedConfig] = useState("");
  const [periodMonth, setPeriodMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );
  const [dueDate, setDueDate] = useState("");
  const [preview, setPreview] = useState<
    { unit_id: string; unit_number: string; owner_name: string; amount: number }[]
  >([]);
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
        .select("*")
        .eq("scheme_id", scheme.id)
        .order("unit_number");
      setUnits(u || []);
    }
    load();
  }, [scheme.id]);

  useEffect(() => {
    if (!selectedConfig || units.length === 0) {
      setPreview([]);
      return;
    }

    const config = configs.find((c) => c.id === selectedConfig);
    if (!config) return;

    const levyConfig = {
      levy_type: config.levy_type as "fixed" | "pq_based",
      total_budget: config.total_budget ? Number(config.total_budget) : null,
      fixed_amount: config.fixed_amount ? Number(config.fixed_amount) : null,
    };

    const items = units.map((unit) => ({
      unit_id: unit.id,
      unit_number: unit.unit_number,
      owner_name: unit.owner_name || "No owner",
      amount: calculateUnitLevy(levyConfig, {
        id: unit.id,
        unit_number: unit.unit_number,
        pq_value: Number(unit.pq_value),
      }),
    }));

    setPreview(items);
  }, [selectedConfig, units, configs]);

  // Set default due date to 7th of selected month
  useEffect(() => {
    if (periodMonth) {
      setDueDate(`${periodMonth}-07`);
    }
  }, [periodMonth]);

  async function handleGenerate() {
    if (!selectedConfig || !periodMonth || !dueDate) return;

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
        levy_config_id: selectedConfig,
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

    setSuccess(`Successfully generated ${data.count} invoices`);
    setLoading(false);
    setTimeout(() => router.push("/invoices"), 1500);
  }

  const total = preview.reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Generate Invoices</h1>
        <p className="text-sm text-muted-foreground">
          Create monthly levy invoices for all units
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

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label>Levy Configuration</Label>
          <Select value={selectedConfig} onValueChange={setSelectedConfig}>
            <SelectTrigger>
              <SelectValue placeholder="Select a levy config" />
            </SelectTrigger>
            <SelectContent>
              {configs.map((config) => (
                <SelectItem key={config.id} value={config.id}>
                  {config.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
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

      {preview.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Invoice Preview</span>
              <span className="text-base">Total: {formatZAR(total)}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Unit</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {preview.map((item) => (
                  <TableRow key={item.unit_id}>
                    <TableCell className="font-medium">
                      {item.unit_number}
                    </TableCell>
                    <TableCell>{item.owner_name}</TableCell>
                    <TableCell className="text-right">
                      {formatZAR(item.amount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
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
          : `Generate ${preview.length} Invoices`}
      </Button>
    </div>
  );
}
