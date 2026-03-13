export type { Scheme, Unit, Profile, LevyConfig, Invoice, Payment } from "./database";

export type UserRole = "trustee" | "owner";

export interface SchemeContext {
  scheme: {
    id: string;
    name: string;
  };
  profile: {
    id: string;
    full_name: string;
    email: string;
    role: UserRole;
    unit_id: string | null;
  };
}

export interface UnitWithBalance {
  id: string;
  unit_number: string;
  floor_area_m2: number;
  pq_value: number;
  owner_name: string | null;
  owner_email: string | null;
  outstanding_cents: number;
}

export interface InvoiceWithUnit {
  id: string;
  unit_id: string;
  unit_number: string;
  owner_name: string | null;
  levy_name: string;
  period_start: string;
  period_end: string;
  amount_cents: number;
  status: string;
  due_date: string;
  paid_cents: number;
}
