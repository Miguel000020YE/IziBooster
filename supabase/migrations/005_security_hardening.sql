-- ============================================================
-- IziBooster - Migration 005 : Durcissement sécurité fonctions & RPC
-- ============================================================

-- Fixer le search_path du trigger set_updated_at
ALTER FUNCTION public.set_updated_at() SET search_path = public;

-- Restreindre les fonctions SECURITY DEFINER sensibles au rôle service_role uniquement
REVOKE ALL ON FUNCTION public.credit_wallet_from_deposit(text, numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.credit_wallet_from_deposit(text, numeric) TO service_role;

REVOKE ALL ON FUNCTION public.place_order_debit(uuid, uuid, text, integer, numeric, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_order_debit(uuid, uuid, text, integer, numeric, text) TO service_role;

REVOKE ALL ON FUNCTION public.sync_order_status_with_refund(uuid, text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_order_status_with_refund(uuid, text, integer, integer) TO service_role;

-- Le trigger handle_new_user n'a pas à être appelable directement via RPC
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
