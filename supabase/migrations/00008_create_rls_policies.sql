-- ============================================
-- SCHEMES
-- ============================================
CREATE POLICY "Users can view their own scheme"
  ON public.schemes FOR SELECT
  USING (id = public.get_my_scheme_id());

CREATE POLICY "Trustees can update their scheme"
  ON public.schemes FOR UPDATE
  USING (id = public.get_my_scheme_id() AND public.is_trustee())
  WITH CHECK (id = public.get_my_scheme_id() AND public.is_trustee());

-- Allow insert during registration (no profile exists yet, so use service role for this)
CREATE POLICY "Allow insert for authenticated users"
  ON public.schemes FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================
-- PROFILES
-- ============================================
CREATE POLICY "Users can view profiles in their scheme"
  ON public.profiles FOR SELECT
  USING (scheme_id = public.get_my_scheme_id());

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (id = auth.uid());

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "Trustees can insert profiles (invites)"
  ON public.profiles FOR INSERT
  WITH CHECK (scheme_id = public.get_my_scheme_id() AND public.is_trustee());

-- ============================================
-- UNITS
-- ============================================
CREATE POLICY "Users can view units in their scheme"
  ON public.units FOR SELECT
  USING (scheme_id = public.get_my_scheme_id());

CREATE POLICY "Trustees can insert units"
  ON public.units FOR INSERT
  WITH CHECK (scheme_id = public.get_my_scheme_id() AND public.is_trustee());

CREATE POLICY "Trustees can update units"
  ON public.units FOR UPDATE
  USING (scheme_id = public.get_my_scheme_id() AND public.is_trustee())
  WITH CHECK (scheme_id = public.get_my_scheme_id() AND public.is_trustee());

CREATE POLICY "Trustees can delete units"
  ON public.units FOR DELETE
  USING (scheme_id = public.get_my_scheme_id() AND public.is_trustee());

-- ============================================
-- LEVY CONFIGS
-- ============================================
CREATE POLICY "Users can view levy configs in their scheme"
  ON public.levy_configs FOR SELECT
  USING (scheme_id = public.get_my_scheme_id());

CREATE POLICY "Trustees can manage levy configs"
  ON public.levy_configs FOR INSERT
  WITH CHECK (scheme_id = public.get_my_scheme_id() AND public.is_trustee());

CREATE POLICY "Trustees can update levy configs"
  ON public.levy_configs FOR UPDATE
  USING (scheme_id = public.get_my_scheme_id() AND public.is_trustee())
  WITH CHECK (scheme_id = public.get_my_scheme_id() AND public.is_trustee());

-- ============================================
-- INVOICES
-- ============================================
CREATE POLICY "Trustees can view all invoices in scheme"
  ON public.invoices FOR SELECT
  USING (scheme_id = public.get_my_scheme_id() AND public.is_trustee());

CREATE POLICY "Owners can view own invoices"
  ON public.invoices FOR SELECT
  USING (scheme_id = public.get_my_scheme_id() AND unit_id = public.get_my_unit_id());

CREATE POLICY "Trustees can insert invoices"
  ON public.invoices FOR INSERT
  WITH CHECK (scheme_id = public.get_my_scheme_id() AND public.is_trustee());

CREATE POLICY "Trustees can update invoices"
  ON public.invoices FOR UPDATE
  USING (scheme_id = public.get_my_scheme_id() AND public.is_trustee())
  WITH CHECK (scheme_id = public.get_my_scheme_id() AND public.is_trustee());

-- ============================================
-- PAYMENTS
-- ============================================
CREATE POLICY "Trustees can view all payments in scheme"
  ON public.payments FOR SELECT
  USING (scheme_id = public.get_my_scheme_id() AND public.is_trustee());

CREATE POLICY "Owners can view own payments"
  ON public.payments FOR SELECT
  USING (scheme_id = public.get_my_scheme_id() AND unit_id = public.get_my_unit_id());

CREATE POLICY "Trustees can record payments"
  ON public.payments FOR INSERT
  WITH CHECK (scheme_id = public.get_my_scheme_id() AND public.is_trustee());
