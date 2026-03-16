"use client";

import { useState, useEffect } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus } from "lucide-react";
import { LEVY_CATEGORIES } from "@/lib/constants";

export function AddLevyDialog({ schemeId }: { schemeId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [levyType, setLevyType] = useState<"fixed" | "pq_based">("pq_based");
  const [category, setCategory] = useState("Levies");
  const [customCategory, setCustomCategory] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [existingCategories, setExistingCategories] = useState<string[]>([]);
  const [form, setForm] = useState({
    name: "",
    total_budget: "",
    fixed_amount: "",
    effective_from: new Date().toISOString().split("T")[0],
    is_special: false,
  });

  // Fetch existing custom categories from the scheme's levy configs
  useEffect(() => {
    if (!open) return;
    async function loadCategories() {
      const supabase = createClient();
      const { data } = await supabase
        .from("levy_configs")
        .select("category")
        .eq("scheme_id", schemeId);
      if (data) {
        const unique = Array.from(new Set(data.map((d) => d.category)));
        setExistingCategories(unique);
      }
    }
    loadCategories();
  }, [schemeId, open]);

  // Merge presets with existing custom categories (deduplicated, ordered)
  const allCategories = Array.from(
    new Set([...LEVY_CATEGORIES, ...existingCategories])
  );

  function updateField(field: string, value: string | boolean) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const supabase = createClient();
    const resolvedCategory = showCustomInput ? customCategory.trim() : category;

    if (!resolvedCategory) {
      setError("Category is required");
      setLoading(false);
      return;
    }

    const { error: insertError } = await supabase.from("levy_configs").insert({
      scheme_id: schemeId,
      name: form.name,
      category: resolvedCategory,
      levy_type: levyType,
      total_budget:
        levyType === "pq_based"
          ? Math.round(parseFloat(form.total_budget) * 100)
          : null,
      fixed_amount:
        levyType === "fixed"
          ? Math.round(parseFloat(form.fixed_amount) * 100)
          : null,
      is_special: form.is_special,
      effective_from: form.effective_from,
    });

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    setOpen(false);
    setLoading(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          New Levy Config
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Levy Configuration</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="name">Levy Name</Label>
            <Input
              id="name"
              value={form.name}
              onChange={(e) => updateField("name", e.target.value)}
              placeholder="e.g. Administrative Levy"
              required
            />
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            {showCustomInput ? (
              <div className="flex gap-2">
                <Input
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Enter new category name"
                  autoFocus
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="shrink-0"
                  onClick={() => {
                    setShowCustomInput(false);
                    setCustomCategory("");
                  }}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {allCategories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="shrink-0"
                  onClick={() => setShowCustomInput(true)}
                  title="Add new category"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Groups this levy under a section on statements
            </p>
          </div>
          <div className="space-y-2">
            <Label>Levy Type</Label>
            <Select
              value={levyType}
              onValueChange={(v) => setLevyType(v as "fixed" | "pq_based")}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pq_based">
                  PQ-Based (proportional to floor area)
                </SelectItem>
                <SelectItem value="fixed">
                  Fixed (same amount per unit)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          {levyType === "pq_based" ? (
            <div className="space-y-2">
              <Label htmlFor="total_budget">
                Total Monthly Budget (ZAR)
              </Label>
              <Input
                id="total_budget"
                type="number"
                step="0.01"
                min="0"
                value={form.total_budget}
                onChange={(e) => updateField("total_budget", e.target.value)}
                placeholder="e.g. 15000"
                required
              />
              <p className="text-xs text-muted-foreground">
                Each unit pays a share based on their participation quota
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="fixed_amount">
                Amount Per Unit (ZAR)
              </Label>
              <Input
                id="fixed_amount"
                type="number"
                step="0.01"
                min="0"
                value={form.fixed_amount}
                onChange={(e) => updateField("fixed_amount", e.target.value)}
                placeholder="e.g. 3000"
                required
              />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="effective_from">Effective From</Label>
            <Input
              id="effective_from"
              type="date"
              value={form.effective_from}
              onChange={(e) => updateField("effective_from", e.target.value)}
              required
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_special"
              checked={form.is_special}
              onChange={(e) => updateField("is_special", e.target.checked)}
            />
            <Label htmlFor="is_special">Special Levy</Label>
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Creating..." : "Create Levy Config"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
