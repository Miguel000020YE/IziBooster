-- ============================================================
-- IziBooster - Migration 004 : Droits PostgreSQL (GRANT) pour Supabase API
-- ============================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Droits complets pour service_role (routes serveur, webhooks, admin)
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- Lecture publique du catalogue actif (protégé par RLS)
GRANT SELECT ON public.services TO anon, authenticated;

-- Droits utilisateurs authentifiés (protégés par RLS)
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT ON public.orders TO authenticated;
GRANT SELECT ON public.transactions TO authenticated;
GRANT SELECT, INSERT ON public.support_tickets TO authenticated;

-- Exécution du helper RLS
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
