import { dbError, fail, ok, type Db, type Result } from "./result";

const BAN_FOREVER = "876000h"; // ~100 years; Supabase has no permanent flag

/**
 * Suspend or reactivate a student. Two layers: profiles.status (checked by RLS and requireUser)
 * and an Auth ban so the account cannot sign in or refresh a session at all.
 */
export async function setStudentStatus(db: Db, actingAdminId: string, targetId: string, status: "active" | "suspended"): Promise<Result> {
  if (targetId === actingAdminId) return fail("You can't change your own account status.");
  const { data: roles } = await db.from("user_roles").select("roles(name)").eq("user_id", targetId);
  const names = (roles ?? []).flatMap((r) => (r.roles as unknown as { name: string } | null)?.name ?? []);
  if (names.includes("admin")) return fail("Administrator accounts can't be suspended here.");
  const { data: p } = await db.from("profiles").select("id").eq("id", targetId).maybeSingle();
  if (!p) return fail("Student not found.");

  const { error } = await db.from("profiles").update({ status }).eq("id", targetId);
  if (error) return dbError(error);
  const { error: authErr } = await db.auth.admin.updateUserById(targetId, { ban_duration: status === "suspended" ? BAN_FOREVER : "none" });
  if (authErr) {
    // Roll the profile back so the two layers never disagree.
    await db.from("profiles").update({ status: status === "suspended" ? "active" : "suspended" }).eq("id", targetId);
    console.error("[admin-students]", authErr.message);
    return fail("Couldn't update the sign-in block. No changes were made.");
  }
  return ok(undefined);
}
