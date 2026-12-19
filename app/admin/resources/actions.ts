"use server";

import { redirect } from "next/navigation";
import { adminContext } from "@/lib/auth/admin-context";
import { formToObject, isUuid, refreshAdmin, stateFrom, zodState } from "@/lib/admin/action-helpers";
import { invalidatePublic } from "@/lib/admin/invalidate";
import { checkUpload } from "@/lib/admin/uploads";
import { resourceSchema, uploadRequestSchema } from "@/lib/validations/admin";
import * as svc from "@/services/admin/resources";
import type { ActionState } from "@/lib/validations/auth";

export type UploadTicket =
  | { ok: true; bucket: "resources" | "course-media"; path: string; token: string; resourceKind: string | null }
  | { ok: false; error: string };

/**
 * Step 1 of a direct-to-storage upload. The browser then sends the file straight to Supabase,
 * so large files never pass through Vercel's request-size and time limits.
 */
export async function requestUploadAction(input: unknown): Promise<UploadTicket> {
  const { db } = await adminContext();
  const p = uploadRequestSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Invalid upload request." };
  const check = checkUpload(p.data.kind, p.data.filename, p.data.size, crypto.randomUUID());
  if (!check.ok) return check;
  const { data, error } = await db.storage.from(check.bucket).createSignedUploadUrl(check.path);
  if (error || !data) { console.error("[upload]", error?.message); return { ok: false, error: "Couldn't start the upload. Check the storage setup." }; }
  return { ok: true, bucket: check.bucket, path: check.path, token: data.token, resourceKind: check.resourceKind };
}

async function removeObject(db: Awaited<ReturnType<typeof adminContext>>["db"], path: string | null) {
  if (path) await db.storage.from("resources").remove([path]);
}

export async function saveResourceAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const parsed = resourceSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodState(parsed.error);
  const id = fd.get("id");

  if (!id) {
    const r = await svc.createResource(db, parsed.data);
    if (!r.ok) return stateFrom(r, "");
    invalidatePublic("resources", "courses");
    redirect(`/admin/resources/${r.data.id}?created=1`);
  }
  if (!isUuid(id)) return { error: "Invalid request." };
  const r = await svc.updateResource(db, id, parsed.data);
  if (r.ok) {
    await removeObject(db, r.data.replacedPath);
    invalidatePublic("resources", "courses");
    refreshAdmin();
  }
  return stateFrom(r, "Resource saved.");
}

export async function deleteResourceAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const id = fd.get("id");
  if (!isUuid(id)) return { error: "Invalid request." };
  const r = await svc.deleteResource(db, id);
  if (!r.ok) return stateFrom(r, "");
  await removeObject(db, r.data.storagePath);
  invalidatePublic("resources", "courses");
  redirect("/admin/resources");
}

export async function grantAccessAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const id = fd.get("resource_id");
  if (!isUuid(id)) return { error: "Invalid request." };
  const r = await svc.grantByEmail(db, id, String(fd.get("email") ?? ""));
  if (r.ok) refreshAdmin();
  return stateFrom(r, "Access granted.");
}

export async function revokeAccessAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const rid = fd.get("resource_id"), uid = fd.get("user_id");
  if (!isUuid(rid) || !isUuid(uid)) return { error: "Invalid request." };
  const r = await svc.revokeGrant(db, rid, uid);
  if (r.ok) refreshAdmin();
  return stateFrom(r, "Access removed.");
}
