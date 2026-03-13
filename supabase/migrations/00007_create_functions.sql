-- Helper: get current user's scheme_id
CREATE OR REPLACE FUNCTION public.get_my_scheme_id()
RETURNS UUID AS $$
  SELECT scheme_id FROM public.profiles WHERE id = auth.uid()
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Helper: check if current user is a trustee
CREATE OR REPLACE FUNCTION public.is_trustee()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'trustee'
  )
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Helper: get current user's unit_id
CREATE OR REPLACE FUNCTION public.get_my_unit_id()
RETURNS UUID AS $$
  SELECT unit_id FROM public.profiles WHERE id = auth.uid()
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Recalculate PQ values for all units in a scheme
CREATE OR REPLACE FUNCTION public.recalculate_pq(p_scheme_id UUID)
RETURNS VOID AS $$
  UPDATE public.units
  SET pq_value = floor_area_m2 / NULLIF(
    (SELECT SUM(floor_area_m2) FROM public.units WHERE scheme_id = p_scheme_id),
    0
  ),
  updated_at = now()
  WHERE scheme_id = p_scheme_id;
$$ LANGUAGE SQL SECURITY DEFINER;

-- Get outstanding balance for a unit (total invoiced minus total paid)
CREATE OR REPLACE FUNCTION public.get_unit_balance(p_unit_id UUID)
RETURNS BIGINT AS $$
  SELECT COALESCE(
    (SELECT SUM(amount_cents) FROM public.invoices WHERE unit_id = p_unit_id AND status IN ('issued', 'partially_paid', 'overdue')),
    0
  ) - COALESCE(
    (SELECT SUM(amount_cents) FROM public.payments WHERE unit_id = p_unit_id),
    0
  );
$$ LANGUAGE SQL SECURITY DEFINER;

-- Auto-create profile when user is created via trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Profile is created explicitly during registration, not via trigger
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
