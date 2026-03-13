CREATE TABLE public.schemes (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  address       TEXT,
  num_units     INTEGER NOT NULL CHECK (num_units BETWEEN 2 AND 100),
  financial_year_start INTEGER NOT NULL DEFAULT 3,
  currency      TEXT NOT NULL DEFAULT 'ZAR',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.schemes ENABLE ROW LEVEL SECURITY;
