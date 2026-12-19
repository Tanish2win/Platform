import { describe, expect, it } from "vitest";
import { formatBytes, formatDuration, formatINR, formatLessonDuration } from "@/lib/utils/format";
import { safeNext } from "@/lib/utils/safe-redirect";
import { loginSchema, registerSchema } from "@/lib/validations/auth";
import { newsletterSchema } from "@/lib/validations/newsletter";

describe("formatting", () => {
  it("formats paise as INR", () => {
    expect(formatINR(69900)).toBe("₹699");
    expect(formatINR(0)).toBe("₹0");
    expect(formatINR(49950)).toBe("₹499.50");
  });
  it("formats durations", () => {
    expect(formatDuration(0)).toBe("");
    expect(formatDuration(45)).toBe("45 min");
    expect(formatDuration(120)).toBe("2 hr");
    expect(formatDuration(540)).toBe("9 hr");
    expect(formatDuration(95)).toBe("1 hr 35 min");
    expect(formatLessonDuration(600)).toBe("10 min");
  });
  it("formats bytes", () => {
    expect(formatBytes(null)).toBe("");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.0 MB");
  });
});

describe("safeNext (open-redirect protection)", () => {
  it("allows same-site paths", () => expect(safeNext("/courses/x?y=1")).toBe("/courses/x?y=1"));
  it.each(["//evil.com", "https://evil.com", "/\\evil.com", "javascript:alert(1)", "", null, undefined])(
    "rejects %s", (v) => expect(safeNext(v as string)).toBe("/dashboard"));
});

describe("validation schemas", () => {
  it("accepts a valid registration and normalises email", () => {
    const r = registerSchema.safeParse({ fullName: " Priya Sharma ", email: " PRIYA@Example.com ", password: "abcdefg1" });
    expect(r.success && r.data).toMatchObject({ fullName: "Priya Sharma", email: "priya@example.com" });
  });
  it.each(["short1", "allletters", "12345678", "a".repeat(80) + "1"])("rejects weak password %s", (password) =>
    expect(registerSchema.safeParse({ fullName: "Priya", email: "a@b.co", password }).success).toBe(false));
  it("requires a password at login", () => expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false));
  it("newsletter rejects a filled honeypot", () => {
    expect(newsletterSchema.safeParse({ email: "a@b.co", website: "http://spam" }).success).toBe(false);
    expect(newsletterSchema.safeParse({ email: "a@b.co", website: "" }).success).toBe(true);
  });
});
