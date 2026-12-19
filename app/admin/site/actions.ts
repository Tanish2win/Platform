"use server";

import { adminContext } from "@/lib/auth/admin-context";
import { formToObject, isUuid, refreshAdmin, stateFrom } from "@/lib/admin/action-helpers";
import { invalidatePublic } from "@/lib/admin/invalidate";
import { SECTIONS } from "@/lib/admin/sections";
import * as svc from "@/services/admin/content";
import type { ActionState } from "@/lib/validations/auth";

export async function saveSectionRowAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const key = String(fd.get("section") ?? ""), id = fd.get("id");
  const section = SECTIONS[key];
  if (!section || (id && !isUuid(id))) return { error: "Invalid request." };
  const r = await svc.saveRow(db, key, id ? String(id) : null, formToObject(fd));
  if (r.ok) { invalidatePublic(...section.tags); refreshAdmin(); }
  return stateFrom(r, id ? "Saved." : "Added.");
}

export async function deleteSectionRowAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const key = String(fd.get("section") ?? ""), id = fd.get("id");
  const section = SECTIONS[key];
  if (!section || !isUuid(id)) return { error: "Invalid request." };
  const r = await svc.deleteRow(db, key, id);
  if (r.ok) { invalidatePublic(...section.tags); refreshAdmin(); }
  return stateFrom(r, "Deleted.");
}
