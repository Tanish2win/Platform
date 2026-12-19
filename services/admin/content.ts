import { z } from "zod";
import { SECTIONS, type Field } from "@/lib/admin/sections";
import { blankToNull, checkbox, slugify } from "@/lib/utils/admin-forms";
import { dbError, fail, ok, type Db, type Result } from "./result";

type Raw = Record<string, unknown>;

function fieldSchema(f: Field): z.ZodTypeAny {
  switch (f.type) {
    case "checkbox": return z.preprocess(checkbox, z.boolean());
    case "number": return z.preprocess((v) => (blankToNull(v) === null ? 0 : Number(v)), z.number({ message: `${f.label} must be a number` }).int().min(0).max(100_000));
    case "slug": return z.preprocess(blankToNull, z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens").max(80).nullable());
    default: {
      const base = z.string().trim().max(f.max ?? 500);
      return f.required ? base.min(1, `Enter ${f.label.toLowerCase()}`) : z.preprocess(blankToNull, base.nullable());
    }
  }
}

/** Validates form input against a section's field list. Unknown keys are dropped, so only allowed columns are ever written. */
export function parseSectionInput(sectionKey: string, raw: Raw): Result<Record<string, unknown>> {
  const section = SECTIONS[sectionKey];
  if (!section) return fail("Unknown section.");
  const shape = Object.fromEntries(section.fields.map((f) => [f.name, fieldSchema(f)]));
  const parsed = z.object(shape).safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const i of parsed.error.issues) (fieldErrors[String(i.path[0])] ??= []).push(i.message);
    return fail("Please fix the highlighted fields.", fieldErrors);
  }
  const data = { ...parsed.data } as Record<string, unknown>;
  if (section.fields.some((f) => f.type === "slug") && !data.slug) {
    data.slug = slugify(String(data[section.primary] ?? ""));
    if (!data.slug) return fail("Enter a name so a slug can be generated.", { slug: ["Enter a slug"] });
  }
  return ok(data);
}

export async function saveRow(db: Db, sectionKey: string, id: string | null, raw: Raw): Promise<Result<{ id: string }>> {
  const section = SECTIONS[sectionKey];
  if (!section) return fail("Unknown section.");
  const parsed = parseSectionInput(sectionKey, raw);
  if (!parsed.ok) return parsed;
  const row = parsed.data;

  if (section.table === "announcements") {
    // Stamp the publish time once, the first time an announcement goes live.
    let existingPublishedAt: string | null = null;
    if (id) existingPublishedAt = (await db.from("announcements").select("published_at").eq("id", id).maybeSingle()).data?.published_at ?? null;
    row.published_at = row.is_published ? existingPublishedAt ?? new Date().toISOString() : existingPublishedAt;
  }

  const q = id ? db.from(section.table).update(row).eq("id", id).select("id").single() : db.from(section.table).insert(row).select("id").single();
  const { data, error } = await q;
  if (error) return dbError(error, { unique: "That name or slug is already in use." });
  return ok({ id: data.id as string });
}

export async function deleteRow(db: Db, sectionKey: string, id: string): Promise<Result> {
  const section = SECTIONS[sectionKey];
  if (!section) return fail("Unknown section.");
  const { error } = await db.from(section.table).delete().eq("id", id);
  return error ? dbError(error) : ok(undefined);
}
