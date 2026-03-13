CREATE TABLE public.invoices (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id      UUID NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  unit_id        UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  levy_config_id UUID NOT NULL REFERENCES public.levy_configs(id) ON DELETE RESTRICT,
  period_start   DATE NOT NULL,
  period_end     DATE NOT NULL,
  amount_cents   BIGINT NOT NULL,
  status         TEXT NOT NULL CHECK (status IN ('draft', 'issued', 'paid', 'partially_paid', 'overdue')) DEFAULT 'draft',
  issued_at      TIMESTAMPTZ,
  due_date       DATE NOT NULL,
  notes          TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(unit_id, levy_config_id, period_start)
);

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
