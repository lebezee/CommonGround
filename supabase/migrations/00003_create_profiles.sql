CREATE TABLE public.profiles (
  id            UUID PRIMARY KEY,
  scheme_id     UUID NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL,
  phone         TEXT,
  role          TEXT NOT NULL CHECK (role IN ('trustee', 'owner')) DEFAULT 'owner',
  unit_id       UUID REFERENCES public.units(id) ON DELETE SET NULL,
  invited_at    TIMESTAMPTZ,
  accepted_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add the foreign key from units.owner_id to profiles now that both tables exist
ALTER TABLE public.units
  ADD CONSTRAINT units_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
