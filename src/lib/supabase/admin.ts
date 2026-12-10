import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getSupabasePublicEnv } from "./env";

/**
 * Client administrateur Supabase (service_role) réservé aux routes serveur sécurisées
 * (webhooks de paiement, tâches cron, opérations atomiques sur les soldes).
 */
export function createAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error(
      "createAdminClient() ne doit jamais être appelé côté navigateur."
    );
  }

  const { url } = getSupabasePublicEnv();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceRoleKey) {
    throw new Error(
      "Variable SUPABASE_SERVICE_ROLE_KEY manquante dans .env.local."
    );
  }

  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
