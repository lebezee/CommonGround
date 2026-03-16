"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useScheme } from "@/hooks/use-scheme";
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
import { Copy, Send, Save } from "lucide-react";

export default function SettingsPage() {
  const { scheme, profile } = useScheme();
  const [units, setUnits] = useState<any[]>([]);
  const [selectedUnit, setSelectedUnit] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Bank details state
  const [bankName, setBankName] = useState("");
  const [bankAccountName, setBankAccountName] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankBranchCode, setBankBranchCode] = useState("");
  const [bankReferencePrefix, setBankReferencePrefix] = useState("");
  const [bankSaving, setBankSaving] = useState(false);
  const [bankSuccess, setBankSuccess] = useState("");
  const [bankError, setBankError] = useState("");

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data } = await supabase
        .from("units")
        .select("*")
        .eq("scheme_id", scheme.id)
        .order("unit_number");
      setUnits(data || []);

      // Load bank details from scheme
      const { data: schemeData } = await supabase
        .from("schemes")
        .select(
          "bank_name, bank_account_name, bank_account_number, bank_branch_code, bank_reference_prefix"
        )
        .eq("id", scheme.id)
        .single();

      if (schemeData) {
        setBankName(schemeData.bank_name || "");
        setBankAccountName(schemeData.bank_account_name || "");
        setBankAccountNumber(schemeData.bank_account_number || "");
        setBankBranchCode(schemeData.bank_branch_code || "");
        setBankReferencePrefix(schemeData.bank_reference_prefix || "");
      }
    }
    load();
  }, [scheme.id]);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInviteUrl("");

    const response = await fetch("/api/invitations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        unit_id: selectedUnit,
        full_name: fullName,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      setError(data.error || "Failed to create invitation");
      setLoading(false);
      return;
    }

    setInviteUrl(data.invite_url);
    setLoading(false);
  }

  async function handleSaveBankDetails(e: React.FormEvent) {
    e.preventDefault();
    setBankSaving(true);
    setBankError("");
    setBankSuccess("");

    const supabase = createClient();
    const { error } = await supabase
      .from("schemes")
      .update({
        bank_name: bankName || null,
        bank_account_name: bankAccountName || null,
        bank_account_number: bankAccountNumber || null,
        bank_branch_code: bankBranchCode || null,
        bank_reference_prefix: bankReferencePrefix || null,
      })
      .eq("id", scheme.id);

    if (error) {
      setBankError(error.message);
    } else {
      setBankSuccess("Bank details saved successfully");
      setTimeout(() => setBankSuccess(""), 3000);
    }
    setBankSaving(false);
  }

  function copyToClipboard() {
    navigator.clipboard.writeText(inviteUrl);
  }

  if (profile.role !== "trustee") {
    return (
      <div className="flex h-40 items-center justify-center text-muted-foreground">
        Only trustees can access settings
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your body corporate scheme
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Scheme Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <span className="text-muted-foreground">Name:</span> {scheme.name}
          </p>
          <p>
            <span className="text-muted-foreground">Scheme ID:</span>{" "}
            <code className="text-xs">{scheme.id}</code>
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bank Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveBankDetails} className="space-y-4">
            {bankError && (
              <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                {bankError}
              </div>
            )}
            {bankSuccess && (
              <div className="rounded-md bg-green-50 p-3 text-sm text-green-700">
                {bankSuccess}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="bank_name">Bank Name</Label>
              <Input
                id="bank_name"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="e.g. FNB"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bank_account_name">Account Name</Label>
              <Input
                id="bank_account_name"
                value={bankAccountName}
                onChange={(e) => setBankAccountName(e.target.value)}
                placeholder="e.g. Green Meadows Body Corporate"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bank_account_number">Account Number</Label>
              <Input
                id="bank_account_number"
                value={bankAccountNumber}
                onChange={(e) => setBankAccountNumber(e.target.value)}
                placeholder="e.g. 62012345678"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bank_branch_code">Branch Code</Label>
              <Input
                id="bank_branch_code"
                value={bankBranchCode}
                onChange={(e) => setBankBranchCode(e.target.value)}
                placeholder="e.g. 250655"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bank_reference_prefix">
                Payment Reference Prefix
              </Label>
              <Input
                id="bank_reference_prefix"
                value={bankReferencePrefix}
                onChange={(e) => setBankReferencePrefix(e.target.value)}
                placeholder="e.g. Unit"
              />
              <p className="text-xs text-muted-foreground">
                Prefix added before unit number for payment references (e.g.
                &quot;Unit&quot; + &quot;12&quot; = &quot;Unit12&quot;)
              </p>
            </div>

            <Button type="submit" className="w-full" disabled={bankSaving}>
              <Save className="mr-2 h-4 w-4" />
              {bankSaving ? "Saving..." : "Save Bank Details"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Invite Owner</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleInvite} className="space-y-4">
            {error && (
              <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Label>Unit</Label>
              <Select value={selectedUnit} onValueChange={setSelectedUnit}>
                <SelectTrigger>
                  <SelectValue placeholder="Select unit" />
                </SelectTrigger>
                <SelectContent>
                  {units.map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>
                      {unit.unit_number}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="inv_name">Owner Full Name</Label>
              <Input
                id="inv_name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="inv_email">Owner Email</Label>
              <Input
                id="inv_email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={loading || !selectedUnit}
            >
              <Send className="mr-2 h-4 w-4" />
              {loading ? "Creating..." : "Create Invitation"}
            </Button>
          </form>

          {inviteUrl && (
            <div className="mt-4 space-y-2">
              <Label>Invitation Link</Label>
              <div className="flex gap-2">
                <Input value={inviteUrl} readOnly className="text-xs" />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={copyToClipboard}
                  title="Copy to clipboard"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Share this link with the owner to let them create their account
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
