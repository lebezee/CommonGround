CREATE TABLE public.levy_configs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id     UUID NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  levy_type     TEXT NOT NULL CHECK (levy_type IN ('fixed', 'pq_based')),
  total_budget  BIGINT,
  fixed_amount  BIGINT,
  is_special    BOOLEAN NOT NULL DEFAULT false,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  effective_from DATE NOT NULL,
  effective_to   DATE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.levy_configs ENABLE ROW LEVEL SECURITY;
