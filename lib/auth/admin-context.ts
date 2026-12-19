import "server-only";
import { requireAdmin } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Every admin Server Action and admin page starts here. requireAdmin() re-checks the
 * signed-in user's role in Postgres; only then do we hand out the service-role client.
 */
export async function adminContext() {
  const { user } = await requireAdmin();
  return { user, db: createAdminClient() };
}
