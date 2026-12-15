import { Navbar } from "@/components/navbar";
import { getCurrentUserWithProfile } from "@/lib/auth/session";

export async function NavbarServer() {
  const session = await getCurrentUserWithProfile();

  return (
    <Navbar
      isAuthenticated={Boolean(session.user)}
      userEmail={session.user?.email ?? null}
      balanceXof={Number(session.profile?.balance_xof ?? 0)}
      balanceUsd={Number(session.profile?.balance_usd ?? 0)}
      isAdmin={session.profile?.role === "admin"}
    />
  );
}
