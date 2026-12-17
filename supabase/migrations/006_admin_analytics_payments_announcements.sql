-- ============================================================
-- IziBooster - Migration 006 : Visites, Moyens de paiement & Annonces clients
-- ============================================================

-- 1. SITE_VISITS (Suivi des visites et pays d'origine)
CREATE TABLE IF NOT EXISTS public.site_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  country_code TEXT NOT NULL DEFAULT 'XX',
  path TEXT NOT NULL DEFAULT '/',
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_site_visits_created_at
  ON public.site_visits(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_site_visits_country_code
  ON public.site_visits(country_code);
CREATE INDEX IF NOT EXISTS idx_site_visits_session_id
  ON public.site_visits(session_id);

ALTER TABLE public.site_visits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "site_visits_admin_read" ON public.site_visits;
CREATE POLICY "site_visits_admin_read"
  ON public.site_visits FOR SELECT
  USING (public.is_admin());

-- 2. PAYMENT_METHODS (Moyens de paiement & passerelles configurables depuis l'admin)
CREATE TABLE IF NOT EXISTS public.payment_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  label TEXT NOT NULL,
  gateway TEXT NOT NULL CHECK (gateway IN ('feexpay', 'fedapay', 'cinetpay', 'manual')),
  requires_phone BOOLEAN NOT NULL DEFAULT TRUE,
  instructions TEXT,
  config JSONB NOT NULL DEFAULT '{}'::JSONB,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_methods_active_sort
  ON public.payment_methods(is_active, sort_order);

DROP TRIGGER IF EXISTS trg_payment_methods_updated_at ON public.payment_methods;
CREATE TRIGGER trg_payment_methods_updated_at
  BEFORE UPDATE ON public.payment_methods
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;

-- Lecture/écriture stricte admin (les champs publics passent par /api/payment-methods sans exposer config)
DROP POLICY IF EXISTS "payment_methods_admin_only" ON public.payment_methods;
CREATE POLICY "payment_methods_admin_only"
  ON public.payment_methods FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

INSERT INTO public.payment_methods (code, label, gateway, requires_phone, instructions, is_active, sort_order)
VALUES
  ('mobile_money', 'Mobile Money', 'feexpay', TRUE, NULL, TRUE, 1),
  ('card', 'Visa / Mastercard', 'feexpay', FALSE, NULL, TRUE, 2)
ON CONFLICT (code) DO NOTHING;

-- 3. ANNOUNCEMENTS (Messages admin diffusés sur le tableau de bord / espace des clients)
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'success')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_announcements_active_created
  ON public.announcements(is_active, created_at DESC);

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "announcements_read_authenticated" ON public.announcements;
CREATE POLICY "announcements_read_authenticated"
  ON public.announcements FOR SELECT
  TO authenticated
  USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "announcements_admin_all" ON public.announcements;
CREATE POLICY "announcements_admin_all"
  ON public.announcements FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4. GRANTS
GRANT ALL ON public.site_visits TO service_role;
GRANT ALL ON public.payment_methods TO service_role;
GRANT ALL ON public.announcements TO service_role;

GRANT SELECT ON public.site_visits TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_methods TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.announcements TO authenticated;
