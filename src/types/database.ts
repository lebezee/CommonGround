export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      schemes: {
        Row: {
          id: string;
          name: string;
          address: string | null;
          num_units: number;
          financial_year_start: number;
          currency: string;
          bank_name: string | null;
          bank_account_name: string | null;
          bank_account_number: string | null;
          bank_branch_code: string | null;
          bank_reference_prefix: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          address?: string | null;
          num_units: number;
          financial_year_start?: number;
          currency?: string;
          bank_name?: string | null;
          bank_account_name?: string | null;
          bank_account_number?: string | null;
          bank_branch_code?: string | null;
          bank_reference_prefix?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          address?: string | null;
          num_units?: number;
          financial_year_start?: number;
          currency?: string;
          bank_name?: string | null;
          bank_account_name?: string | null;
          bank_account_number?: string | null;
          bank_branch_code?: string | null;
          bank_reference_prefix?: string | null;
          updated_at?: string;
        };
      };
      units: {
        Row: {
          id: string;
          scheme_id: string;
          unit_number: string;
          floor_area_m2: number;
          pq_value: number;
          owner_name: string | null;
          owner_email: string | null;
          owner_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          scheme_id: string;
          unit_number: string;
          floor_area_m2: number;
          pq_value: number;
          owner_name?: string | null;
          owner_email?: string | null;
          owner_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          scheme_id?: string;
          unit_number?: string;
          floor_area_m2?: number;
          pq_value?: number;
          owner_name?: string | null;
          owner_email?: string | null;
          owner_id?: string | null;
          updated_at?: string;
        };
      };
      profiles: {
        Row: {
          id: string;
          scheme_id: string;
          full_name: string;
          email: string;
          phone: string | null;
          role: "trustee" | "owner";
          unit_id: string | null;
          invited_at: string | null;
          accepted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          scheme_id: string;
          full_name: string;
          email: string;
          phone?: string | null;
          role?: "trustee" | "owner";
          unit_id?: string | null;
          invited_at?: string | null;
          accepted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          scheme_id?: string;
          full_name?: string;
          email?: string;
          phone?: string | null;
          role?: "trustee" | "owner";
          unit_id?: string | null;
          accepted_at?: string | null;
          updated_at?: string;
        };
      };
      levy_configs: {
        Row: {
          id: string;
          scheme_id: string;
          name: string;
          category: string;
          levy_type: "fixed" | "pq_based";
          total_budget: number | null;
          fixed_amount: number | null;
          is_special: boolean;
          is_active: boolean;
          effective_from: string;
          effective_to: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          scheme_id: string;
          name: string;
          category?: string;
          levy_type: "fixed" | "pq_based";
          total_budget?: number | null;
          fixed_amount?: number | null;
          is_special?: boolean;
          is_active?: boolean;
          effective_from: string;
          effective_to?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          scheme_id?: string;
          name?: string;
          category?: string;
          levy_type?: "fixed" | "pq_based";
          total_budget?: number | null;
          fixed_amount?: number | null;
          is_special?: boolean;
          is_active?: boolean;
          effective_from?: string;
          effective_to?: string | null;
          updated_at?: string;
        };
      };
      invoices: {
        Row: {
          id: string;
          scheme_id: string;
          unit_id: string;
          levy_config_id: string;
          period_start: string;
          period_end: string;
          amount_cents: number;
          status: "draft" | "issued" | "paid" | "partially_paid" | "overdue";
          issued_at: string | null;
          due_date: string;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          scheme_id: string;
          unit_id: string;
          levy_config_id: string;
          period_start: string;
          period_end: string;
          amount_cents: number;
          status?: "draft" | "issued" | "paid" | "partially_paid" | "overdue";
          issued_at?: string | null;
          due_date: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          scheme_id?: string;
          unit_id?: string;
          levy_config_id?: string;
          period_start?: string;
          period_end?: string;
          amount_cents?: number;
          status?: "draft" | "issued" | "paid" | "partially_paid" | "overdue";
          issued_at?: string | null;
          due_date?: string;
          notes?: string | null;
          updated_at?: string;
        };
      };
      payments: {
        Row: {
          id: string;
          scheme_id: string;
          invoice_id: string;
          unit_id: string;
          amount_cents: number;
          payment_date: string;
          payment_method: "eft" | "cash" | "debit_order" | "other";
          reference: string | null;
          recorded_by: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          scheme_id: string;
          invoice_id: string;
          unit_id: string;
          amount_cents: number;
          payment_date: string;
          payment_method?: "eft" | "cash" | "debit_order" | "other";
          reference?: string | null;
          recorded_by?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          scheme_id?: string;
          invoice_id?: string;
          unit_id?: string;
          amount_cents?: number;
          payment_date?: string;
          payment_method?: "eft" | "cash" | "debit_order" | "other";
          reference?: string | null;
          recorded_by?: string | null;
          notes?: string | null;
        };
      };
    };
    Functions: {
      recalculate_pq: {
        Args: { p_scheme_id: string };
        Returns: undefined;
      };
      get_unit_balance: {
        Args: { p_unit_id: string };
        Returns: number;
      };
    };
  };
};

// Convenience types
export type Scheme = Database["public"]["Tables"]["schemes"]["Row"];
export type Unit = Database["public"]["Tables"]["units"]["Row"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type LevyConfig = Database["public"]["Tables"]["levy_configs"]["Row"];
export type Invoice = Database["public"]["Tables"]["invoices"]["Row"];
export type Payment = Database["public"]["Tables"]["payments"]["Row"];
