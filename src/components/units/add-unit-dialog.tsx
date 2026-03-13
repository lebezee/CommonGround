"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus } from "lucide-react";

export function AddUnitDialog({ schemeId }: { schemeId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    unit_number: "",
    floor_area_m2: "",
    owner_name: "",
    owner_email: "",
  });

  function updateField(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const supabase = createClient();

    // Insert the unit with pq_value = 0 (will be recalculated)
    const { error: insertError } = await supabase.from("units").insert({
      scheme_id: schemeId,
      unit_number: form.unit_number,
      floor_area_m2: parseFloat(form.floor_area_m2),
      pq_value: 0,
      owner_name: form.owner_name || null,
      owner_email: form.owner_email || null,
    });

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    // Recalculate PQ values for all units in the scheme
    await supabase.rpc("recalculate_pq", { p_scheme_id: schemeId });

    setOpen(false);
    setForm({ unit_number: "", floor_area_m2: "", owner_name: "", owner_email: "" });
    setLoading(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Add Unit
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Unit</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="unit_number">Unit Number</Label>
            <Input
              id="unit_number"
              value={form.unit_number}
              onChange={(e) => updateField("unit_number", e.target.value)}
              placeholder="e.g. Unit 1, 3A"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="floor_area">Floor Area (m&sup2;)</Label>
            <Input
              id="floor_area"
              type="number"
              step="0.01"
              min="1"
              value={form.floor_area_m2}
              onChange={(e) => updateField("floor_area_m2", e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="owner_name">Owner Name (optional)</Label>
            <Input
              id="owner_name"
              value={form.owner_name}
              onChange={(e) => updateField("owner_name", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="owner_email">Owner Email (optional)</Label>
            <Input
              id="owner_email"
              type="email"
              value={form.owner_email}
              onChange={(e) => updateField("owner_email", e.target.value)}
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Adding..." : "Add Unit"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
