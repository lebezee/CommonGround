CREATE TABLE public.units (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id     UUID NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  unit_number   TEXT NOT NULL,
  floor_area_m2 NUMERIC(8,2) NOT NULL,
  pq_value      NUMERIC(8,4) NOT NULL DEFAULT 0,
  owner_name    TEXT,
  owner_email   TEXT,
  owner_id      UUID,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(scheme_id, unit_number)
);

ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
