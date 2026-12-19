import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { allow } from "@/lib/rate-limit";

const idSchema = z.string().uuid();
const NO_STORE = { "Cache-Control": "private, no-store" };
const notFound = () => NextResponse.json({ error: "Not found" }, { status: 404, headers: NO_STORE });

/**
 * Authorise first (Postgres can_access_resource), then hand out a 60-second signed URL.
 * Unauthorised and non-existent resources look identical (404) so IDs can't be probed.
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/resources/[id]/download">) {
  const parsed = idSchema.safeParse((await ctx.params).id);
  if (!parsed.success) return notFound();
  const id = parsed.data;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const who = user?.id ?? `ip:${req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown"}`;
  if (!(await allow("download", who, 60, 60))) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: NO_STORE });
  const { data: allowed, error } = await supabase.rpc("can_access_resource", { uid: user?.id ?? null, rid: id });
  if (error || !allowed) return notFound();

  // Private pointers (storage path / external URL) are only readable with the service role.
  const admin = createAdminClient();
  const { data: r } = await admin.from("resources").select("title, storage_path, external_url").eq("id", id).maybeSingle();
  if (!r) return notFound();

  if (r.storage_path) {
    const ext = r.storage_path.includes(".") ? r.storage_path.split(".").pop() : "";
    const filename = `${r.title.replace(/[^\p{L}\p{N}\s._-]/gu, "").trim() || "resource"}${ext ? `.${ext}` : ""}`;
    const { data, error: signErr } = await admin.storage.from("resources").createSignedUrl(r.storage_path, 60, { download: filename });
    if (signErr || !data) return NextResponse.json({ error: "File unavailable" }, { status: 502, headers: NO_STORE });
    return NextResponse.redirect(data.signedUrl, { status: 302, headers: NO_STORE });
  }
  if (r.external_url && /^https?:\/\//i.test(r.external_url)) {
    return NextResponse.redirect(r.external_url, { status: 302, headers: NO_STORE });
  }
  return notFound();
}
