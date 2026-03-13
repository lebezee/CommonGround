"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useScheme } from "@/hooks/use-scheme";
import { formatZAR, formatPeriod } from "@/lib/formatters";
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

export default function RecordPaymentPage() {
  const router = useRouter();
  const { scheme, profile } = useScheme();
  const [units, setUnits] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [selectedUnit, setSelectedUnit] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [paymentMethod, setPaymentMethod] = useState("eft");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadUnits() {
      const supabase = createClient();
      const { data } = await supabase
        .from("units")
        .select("*")
        .eq("scheme_id", scheme.id)
        .order("unit_number");
      setUnits(data || []);
    }
    loadUnits();
  }, [scheme.id]);

  useEffect(() => {
    async function loadInvoices() {
      if (!selectedUnit) {
        setInvoices([]);
        return;
      }
      const supabase = createClient();
      const { data } = await supabase
        .from("invoices")
        .select("*")
        .eq("unit_id", selectedUnit)
        .in("status", ["issued", "partially_paid", "overdue"])
        .order("period_start", { ascending: false });
      setInvoices(data || []);
    }
    loadInvoices();
  }, [selectedUnit]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    const amountCents = Math.round(parseFloat(amount) * 100);
    const supabase = createClient();

    // Insert the payment
    const { error: paymentError } = await supabase.from("payments").insert({
      scheme_id: scheme.id,
      invoice_id: selectedInvoice,
      unit_id: selectedUnit,
      amount_cents: amountCents,
      payment_date: paymentDate,
      payment_method: paymentMethod,
      reference: reference || null,
      notes: notes || null,
      recorded_by: profile.id,
    });

    if (paymentError) {
      setError(paymentError.message);
      setLoading(false);
      return;
    }

    // Update invoice status based on total payments
    const { data: allPayments } = await supabase
      .from("payments")
      .select("amount_cents")
      .eq("invoice_id", selectedInvoice);

    const totalPaid = (allPayments || []).reduce(
      (sum, p) => sum + Number(p.amount_cents),
      0
    );

    const invoice = invoices.find((i) => i.id === selectedInvoice);
    if (invoice) {
      const invoiceAmount = Number(invoice.amount_cents);
      let newStatus: string;
      if (totalPaid >= invoiceAmount) {
        newStatus = "paid";
      } else if (totalPaid > 0) {
        newStatus = "partially_paid";
      } else {
        newStatus = invoice.status;
      }

      if (newStatus !== invoice.status) {
        await supabase
          .from("invoices")
          .update({ status: newStatus })
          .eq("id", selectedInvoice);
      }
    }

    setSuccess("Payment recorded successfully");
    setLoading(false);
    setTimeout(() => router.push("/payments"), 1500);
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Record Payment</h1>
        <p className="text-sm text-muted-foreground">
          Record a levy payment received from an owner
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

      <Card>
        <CardHeader>
          <CardTitle>Payment Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Unit</Label>
              <Select value={selectedUnit} onValueChange={setSelectedUnit}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a unit" />
                </SelectTrigger>
                <SelectContent>
                  {units.map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>
                      {unit.unit_number} - {unit.owner_name || "No owner"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Outstanding Invoice</Label>
              <Select
                value={selectedInvoice}
                onValueChange={setSelectedInvoice}
                disabled={!selectedUnit}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select an invoice" />
                </SelectTrigger>
                <SelectContent>
                  {invoices.map((inv) => (
                    <SelectItem key={inv.id} value={inv.id}>
                      {formatPeriod(inv.period_start)} -{" "}
                      {formatZAR(Number(inv.amount_cents))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedUnit && invoices.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  No outstanding invoices for this unit
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">Amount (ZAR)</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 3750.00"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="payment_date">Payment Date</Label>
              <Input
                id="payment_date"
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Payment Method</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="eft">EFT</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="debit_order">Debit Order</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reference">Reference (optional)</Label>
              <Input
                id="reference"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="e.g. bank reference number"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes (optional)</Label>
              <Input
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={loading || !selectedUnit || !selectedInvoice || !amount}
            >
              {loading ? "Recording..." : "Record Payment"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
