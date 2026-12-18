-- ============================================================
-- IziBooster - Migration 007 : Historique des e-mails envoyés par l'admin
-- ============================================================

CREATE TABLE IF NOT EXISTS public.admin_emails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  recipient_email TEXT NOT NULL,
  recipient_name TEXT,
  sender_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'smtp',
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'failed')),
  error_message TEXT,
  sent_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_emails_created_at
  ON public.admin_emails(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_emails_recipient_user_id
  ON public.admin_emails(recipient_user_id);

ALTER TABLE public.admin_emails ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_emails_admin_all" ON public.admin_emails;
CREATE POLICY "admin_emails_admin_all"
  ON public.admin_emails FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT ALL ON public.admin_emails TO service_role;
GRANT SELECT, INSERT ON public.admin_emails TO authenticated;
