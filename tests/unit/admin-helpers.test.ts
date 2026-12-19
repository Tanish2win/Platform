import { describe, expect, it } from "vitest";
import { blankToNull, isoToLocalDateTime, localDateTimeToIso, paiseToRupeesInput, parseLines, rupeesToPaise, slugify } from "@/lib/utils/admin-forms";
import { checkUpload, fileExtension, sanitizeFilename } from "@/lib/admin/uploads";

describe("admin form helpers", () => {
  it("slugifies titles", () => {
    expect(slugify("Class 10 Maths: Complete Revision!")).toBe("class-10-maths-complete-revision");
    expect(slugify("  Café  Français ")).toBe("cafe-francais");
    expect(slugify("---")).toBe("");
  });
  it("converts rupees to paise exactly (no float drift)", () => {
    expect(rupeesToPaise("499")).toBe(49900);
    expect(rupeesToPaise("1,499.50")).toBe(149950);
    expect(rupeesToPaise("0.29")).toBe(29);
    expect(rupeesToPaise("19.99")).toBe(1999);
  });
  it.each(["", "  ", "abc", "-5", "1.234", "1e3", null, undefined])("rejects %s as a price", (v) => expect(rupeesToPaise(v)).toBeNull());
  it("formats paise for inputs", () => {
    expect(paiseToRupeesInput(49900)).toBe("499");
    expect(paiseToRupeesInput(149950)).toBe("1499.50");
    expect(paiseToRupeesInput(null)).toBe("");
  });
  it("parses one-per-line lists", () => {
    expect(parseLines("A\r\n  B  \n\nA\nC")).toEqual(["A", "B", "C"]);
    expect(parseLines("x".repeat(500))[0].length).toBe(200);
    expect(parseLines(Array.from({ length: 50 }, (_, i) => `n${i}`).join("\n"))).toHaveLength(20);
  });
  it("turns blanks into null", () => {
    expect(blankToNull("  ")).toBeNull();
    expect(blankToNull(" x ")).toBe("x");
    expect(blankToNull(5)).toBeNull();
  });
  it("round-trips IST date-times", () => {
    const iso = localDateTimeToIso("2026-03-01T09:30");
    expect(iso).toBe("2026-03-01T04:00:00.000Z");
    expect(isoToLocalDateTime(iso)).toBe("2026-03-01T09:30");
    expect(localDateTimeToIso("not a date")).toBeNull();
    expect(localDateTimeToIso("")).toBeNull();
  });
});

describe("upload rules", () => {
  it("extracts extensions safely", () => {
    expect(fileExtension("Notes.PDF")).toBe("pdf");
    expect(fileExtension("a/b\\c.docx")).toBe("docx");
    expect(fileExtension(".env")).toBe("");
    expect(fileExtension("noext")).toBe("");
  });
  it("sanitises filenames (no paths, no odd characters)", () => {
    expect(sanitizeFilename("../../etc/passwd.pdf")).toBe("passwd.pdf");
    expect(sanitizeFilename("My Notes (final) v2.PDF")).toBe("My-Notes-final-v2.pdf");
    expect(sanitizeFilename("गणित.pdf")).toBe("file.pdf");
  });
  it("accepts allowed resource types and builds a private path", () => {
    const r = checkUpload("resource", "Slides.PPTX", 1_000_000, "id1");
    expect(r).toMatchObject({ ok: true, bucket: "resources", path: "id1/Slides.pptx", resourceKind: "ppt" });
  });
  it.each(["virus.exe", "page.html", "script.js", "archive.tar.gz", "noext", "image.svg"])("rejects %s as a resource", (f) =>
    expect(checkUpload("resource", f, 100, "id").ok).toBe(false));
  it("enforces size limits", () => {
    expect(checkUpload("resource", "a.pdf", 50 * 1024 * 1024 + 1, "id").ok).toBe(false);
    expect(checkUpload("resource", "a.pdf", 50 * 1024 * 1024, "id").ok).toBe(true);
    expect(checkUpload("media", "t.png", 5 * 1024 * 1024 + 1, "id").ok).toBe(false);
  });
  it("only allows raster images as course media, in the public bucket", () => {
    expect(checkUpload("media", "t.webp", 1000, "x")).toMatchObject({ ok: true, bucket: "course-media", path: "courses/x.webp" });
    expect(checkUpload("media", "t.svg", 1000, "x").ok).toBe(false);
    expect(checkUpload("media", "t.pdf", 1000, "x").ok).toBe(false);
  });
});
