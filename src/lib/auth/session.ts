import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export type UserProfile = Database["public"]["Tables"]["profiles"]["Row"];

export interface CurrentSession {
  supabaseConfigured: boolean;
  user: { id: string; email: string | null } | null;
  profile: UserProfile | null;
}

export const getCurrentUserWithProfile = cache(
  async (): Promise<CurrentSession> => {
    if (!isSupabaseConfigured()) {
      return { supabaseConfigured: false, user: null, profile: null };
    }

    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return { supabaseConfigured: true, user: null, profile: null };
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      return {
        supabaseConfigured: true,
        user: { id: user.id, email: user.email ?? null },
        profile: profile ?? null,
      };
    } catch {
      return { supabaseConfigured: true, user: null, profile: null };
    }
  }
);
