import { z } from "zod";
import { blankToNull, checkbox, localDateTimeToIso, parseLines, rupeesToPaise } from "@/lib/utils/admin-forms";

const uuid = z.string().uuid();
const optionalUuid = z.preprocess(blankToNull, uuid.nullable());
const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens").min(2).max(80);
const text = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) => z.preprocess(blankToNull, text(max).nullable());

const rupees = (label: string, { required = false } = {}) =>
  z.preprocess(
    (v) => (blankToNull(v) === null ? null : rupeesToPaise(v) ?? Number.NaN),
    required
      ? z.number({ message: `Enter a valid ${label}` }).int().min(0).max(100_000_000)
      : z.number({ message: `Enter a valid ${label}` }).int().min(0).max(100_000_000).nullable(),
  );

export const COURSE_STATUSES = ["draft", "published", "archived"] as const;
export const LEVELS = ["beginner", "intermediate", "advanced", "all_levels"] as const;

export const courseSchema = z.object({
  title: text(140).min(3, "Enter a title"),
  slug,
  short_description: optionalText(240),
  description: optionalText(20_000),
  thumbnail_path: optionalText(300),
  category_id: optionalUuid,
  level: z.enum(LEVELS),
  language: text(40).min(2, "Enter a language"),
  duration_minutes: z.coerce.number().int().min(0).max(100_000),
  price_paise: rupees("price", { required: true }),
  discount_price_paise: rupees("discounted price"),
  learning_outcomes: z.preprocess((v) => parseLines(v), z.array(z.string())),
  prerequisites: z.preprocess((v) => parseLines(v), z.array(z.string())),
  status: z.enum(COURSE_STATUSES),
  is_featured: z.preprocess(checkbox, z.boolean()),
  instructor_ids: z.array(uuid).max(10).default([]),
}).superRefine((c, ctx) => {
  if (c.discount_price_paise !== null && c.discount_price_paise >= (c.price_paise as number))
    ctx.addIssue({ code: "custom", path: ["discount_price_paise"], message: "Discounted price must be lower than the regular price" });
});

export const moduleSchema = z.object({ title: text(140).min(2, "Enter a module title") });

export const lessonSchema = z.object({
  title: text(140).min(2, "Enter a lesson title"),
  description: optionalText(5_000),
  video_provider: z.preprocess(blankToNull, z.enum(["bunny", "mux"]).nullable()),
  video_id: optionalText(120),
  duration_minutes: z.coerce.number().min(0).max(1_000),
  is_free_preview: z.preprocess(checkbox, z.boolean()),
  is_published: z.preprocess(checkbox, z.boolean()),
}).superRefine((l, ctx) => {
  if (l.video_id && !l.video_provider) ctx.addIssue({ code: "custom", path: ["video_provider"], message: "Choose the video provider" });
});

export const RESOURCE_KINDS = ["pdf", "doc", "ppt", "excel", "zip", "image", "link", "video_ref"] as const;
export const VISIBILITIES = ["public", "registered", "purchasers", "specific"] as const;

export const resourceSchema = z.object({
  title: text(160).min(2, "Enter a title"),
  description: optionalText(2_000),
  kind: z.enum(RESOURCE_KINDS),
  storage_path: optionalText(400),
  external_url: optionalText(2_000),
  file_size: z.preprocess((v) => (blankToNull(v) === null ? null : Number(v)), z.number().int().min(0).nullable()),
  mime_type: optionalText(120),
  category_id: optionalUuid,
  course_id: optionalUuid,
  lesson_id: optionalUuid,
  visibility: z.enum(VISIBILITIES),
  is_published: z.preprocess(checkbox, z.boolean()),
}).superRefine((r, ctx) => {
  const external = r.kind === "link" || r.kind === "video_ref";
  if (external) {
    if (!r.external_url || !/^https?:\/\//i.test(r.external_url))
      ctx.addIssue({ code: "custom", path: ["external_url"], message: "Enter a link starting with http:// or https://" });
  } else if (!r.storage_path) {
    ctx.addIssue({ code: "custom", path: ["storage_path"], message: "Upload a file first" });
  }
  if (r.visibility === "purchasers" && !r.course_id)
    ctx.addIssue({ code: "custom", path: ["course_id"], message: "Choose the course whose students can access this" });
  if (r.lesson_id && !r.course_id)
    ctx.addIssue({ code: "custom", path: ["course_id"], message: "Choose the course for this lesson" });
});

export const couponSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,32}$/, "3-32 letters, numbers, hyphens or underscores"),
  discount_type: z.enum(["percent", "fixed"]),
  discount_value: z.coerce.number().min(0),
  max_discount: rupees("maximum discount"),
  starts_at: z.preprocess((v) => localDateTimeToIso(v), z.string().nullable()),
  expires_at: z.preprocess((v) => localDateTimeToIso(v), z.string().nullable()),
  usage_limit: z.preprocess((v) => (blankToNull(v) === null ? null : Number(v)), z.number().int().min(1).max(1_000_000).nullable()),
  per_user_limit: z.coerce.number().int().min(1).max(100),
  is_active: z.preprocess(checkbox, z.boolean()),
  course_ids: z.array(uuid).max(500).default([]),
}).superRefine((c, ctx) => {
  if (c.discount_type === "percent" && (c.discount_value < 1 || c.discount_value > 100))
    ctx.addIssue({ code: "custom", path: ["discount_value"], message: "Percent must be between 1 and 100" });
  if (c.discount_type === "fixed" && !(c.discount_value > 0))
    ctx.addIssue({ code: "custom", path: ["discount_value"], message: "Enter an amount above 0" });
  if (c.starts_at && c.expires_at && c.expires_at <= c.starts_at)
    ctx.addIssue({ code: "custom", path: ["expires_at"], message: "Expiry must be after the start" });
});

export const uploadRequestSchema = z.object({
  kind: z.enum(["resource", "media"]),
  filename: z.string().min(1).max(200),
  size: z.number().int().min(1),
  contentType: z.string().max(150),
});
