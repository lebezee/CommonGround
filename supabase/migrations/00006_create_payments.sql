CREATE TABLE public.payments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id     UUID NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  invoice_id    UUID NOT NULL REFERENCES public.invoices(id) ON DELETE RESTRICT,
  unit_id       UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  amount_cents  BIGINT NOT NULL,
  payment_date  DATE NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('eft', 'cash', 'debit_order', 'other')) DEFAULT 'eft',
  reference     TEXT,
  recorded_by   UUID REFERENCES public.profiles(id),
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
