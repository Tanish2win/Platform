"use server";

import { adminContext } from "@/lib/auth/admin-context";
import { isUuid, refreshAdmin, stateFrom } from "@/lib/admin/action-helpers";
import { setStudentStatus } from "@/services/admin/students";
import type { ActionState } from "@/lib/validations/auth";

export async function setStudentStatusAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db, user } = await adminContext();
  const id = fd.get("id"), status = fd.get("status");
  if (!isUuid(id) || (status !== "active" && status !== "suspended")) return { error: "Invalid request." };
  const r = await setStudentStatus(db, user.id, id, status);
  if (r.ok) refreshAdmin();
  return stateFrom(r, status === "suspended" ? "Account suspended." : "Account reactivated.");
}
