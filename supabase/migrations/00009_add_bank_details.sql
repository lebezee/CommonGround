ALTER TABLE public.schemes
  ADD COLUMN bank_name TEXT,
  ADD COLUMN bank_account_name TEXT,
  ADD COLUMN bank_account_number TEXT,
  ADD COLUMN bank_branch_code TEXT,
  ADD COLUMN bank_reference_prefix TEXT;
