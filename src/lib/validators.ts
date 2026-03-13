import { z } from "zod/v4";

export const loginSchema = z.object({
  email: z.email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  schemeName: z.string().min(1, "Scheme name is required"),
  address: z.string().optional(),
  numUnits: z.coerce.number().int().min(2).max(10),
  fullName: z.string().min(1, "Full name is required"),
  email: z.email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const unitSchema = z.object({
  unit_number: z.string().min(1, "Unit number is required"),
  floor_area_m2: z.coerce.number().positive("Floor area must be positive"),
  owner_name: z.string().optional(),
  owner_email: z
    .union([z.email("Please enter a valid email"), z.literal("")])
    .optional(),
});

export const levyConfigSchema = z
  .object({
    name: z.string().min(1, "Levy name is required"),
    levy_type: z.enum(["fixed", "pq_based"]),
    total_budget: z.coerce.number().positive().optional(),
    fixed_amount: z.coerce.number().positive().optional(),
    is_special: z.boolean().default(false),
    effective_from: z.string().min(1, "Start date is required"),
    effective_to: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.levy_type === "fixed") return data.fixed_amount != null;
      return data.total_budget != null;
    },
    {
      message:
        "Fixed levies require an amount; PQ-based levies require a total budget",
    }
  );

export const paymentSchema = z.object({
  unit_id: z.string().min(1, "Please select a unit"),
  invoice_id: z.string().min(1, "Please select an invoice"),
  amount: z.coerce.number().positive("Amount must be positive"),
  payment_date: z.string().min(1, "Payment date is required"),
  payment_method: z.enum(["eft", "cash", "debit_order", "other"]),
  reference: z.string().optional(),
  notes: z.string().optional(),
});

export const inviteSchema = z.object({
  email: z.email("Please enter a valid email address"),
  unit_id: z.string().min(1, "Please select a unit"),
  full_name: z.string().min(1, "Full name is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type UnitInput = z.infer<typeof unitSchema>;
export type LevyConfigInput = z.infer<typeof levyConfigSchema>;
export type PaymentInput = z.infer<typeof paymentSchema>;
export type InviteInput = z.infer<typeof inviteSchema>;
