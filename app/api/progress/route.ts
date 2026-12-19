import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { allow } from "@/lib/rate-limit";
import { saveProgress } from "@/services/progress.service";

const body = z.object({
  lessonId: z.string().uuid(),
  position: z.number().int().min(0).max(86_400).optional(),
  completed: z.boolean().optional(),
}).refine((b) => b.position !== undefined || b.completed !== undefined, "nothing to save");

const H = { "Cache-Control": "private, no-store" };

export async function POST(req: NextRequest) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400, headers: H });

  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401, headers: H });
  if (!(await allow("progress", user.id, 240, 60))) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: H });

  const r = await saveProgress(sb, user.id, parsed.data);
  if (r.ok) return NextResponse.json({ ok: true }, { headers: H });
  return NextResponse.json({ error: r.status === 403 ? "No access to this lesson" : "Could not save" }, { status: r.status, headers: H });
}
