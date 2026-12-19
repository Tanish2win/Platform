/** Upload rules, shared by the server (authoritative) and the browser uploader (UX only). */
export const MAX_RESOURCE_BYTES = 50 * 1024 * 1024; // Supabase free plan per-file limit
export const MAX_MEDIA_BYTES = 5 * 1024 * 1024;

export const RESOURCE_EXT_KIND: Record<string, string> = {
  pdf: "pdf", doc: "doc", docx: "doc", ppt: "ppt", pptx: "ppt",
  xls: "excel", xlsx: "excel", csv: "excel", zip: "zip",
  png: "image", jpg: "image", jpeg: "image", webp: "image", gif: "image",
};
export const MEDIA_EXT = ["jpg", "jpeg", "png", "webp"];

export function fileExtension(filename: string): string {
  const base = filename.split(/[\\/]/).pop() ?? "";
  const i = base.lastIndexOf(".");
  return i > 0 ? base.slice(i + 1).toLowerCase() : "";
}

export function sanitizeFilename(filename: string): string {
  const base = (filename.split(/[\\/]/).pop() ?? "file").normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  const ext = fileExtension(base);
  const stem = (ext ? base.slice(0, -(ext.length + 1)) : base).replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^[-.]+|[-.]+$/g, "").slice(0, 80) || "file";
  return ext ? `${stem}.${ext}` : stem;
}

export type UploadCheck =
  | { ok: true; bucket: "resources" | "course-media"; path: string; resourceKind: string | null }
  | { ok: false; error: string };

export function checkUpload(
  kind: "resource" | "media", filename: string, size: number, id: string,
): UploadCheck {
  const ext = fileExtension(filename);
  if (kind === "media") {
    if (!MEDIA_EXT.includes(ext)) return { ok: false, error: "Use a JPG, PNG or WebP image." };
    if (size > MAX_MEDIA_BYTES) return { ok: false, error: "Images must be 5 MB or smaller." };
    return { ok: true, bucket: "course-media", path: `courses/${id}.${ext}`, resourceKind: null };
  }
  const resourceKind = RESOURCE_EXT_KIND[ext];
  if (!resourceKind) return { ok: false, error: "That file type isn't supported. Use PDF, Word, PowerPoint, Excel, CSV, ZIP or an image." };
  if (size > MAX_RESOURCE_BYTES) return { ok: false, error: "Files must be 50 MB or smaller." };
  return { ok: true, bucket: "resources", path: `${id}/${sanitizeFilename(filename)}`, resourceKind };
}
