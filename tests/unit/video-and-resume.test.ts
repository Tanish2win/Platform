import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { getPlayback, signEmbedUrl } from "@/lib/video/bunny";
import { adjacentLessons, percent, pickResumeLessonId, type ProgressMap } from "@/lib/utils/resume";

describe("Bunny signed playback", () => {
  it("signs SHA256_HEX(key + videoId + expires) exactly as documented", () => {
    const url = signEmbedUrl({ libraryId: "759", tokenKey: "4742a81b-bf15-42fe-8b1c-8fcb9024c550", videoId: "32d140e2-e4f4-4eec-9d53-20371e9be607", expires: 1623440202 });
    const expected = createHash("sha256").update("4742a81b-bf15-42fe-8b1c-8fcb9024c550" + "32d140e2-e4f4-4eec-9d53-20371e9be607" + "1623440202").digest("hex");
    expect(url).toBe(`https://player.mediadelivery.net/embed/759/32d140e2-e4f4-4eec-9d53-20371e9be607?token=${expected}&expires=1623440202`);
  });
  const env = { BUNNY_STREAM_LIBRARY_ID: "12345", BUNNY_STREAM_TOKEN_AUTH_KEY: "secret-key" } as unknown as NodeJS.ProcessEnv;
  it("returns a short-lived signed URL when configured", () => {
    const p = getPlayback({ video_provider: "bunny", video_id: "abc-12345-def" }, env, 1000);
    expect(p.status).toBe("ready");
    if (p.status === "ready") { expect(p.src).toContain("expires=15400"); expect(p.src).not.toContain("secret-key"); }
  });
  it("never pretends: unconfigured, no video, wrong provider and bad IDs are reported", () => {
    expect(getPlayback({ video_provider: "bunny", video_id: null }, env).status).toBe("none");
    expect(getPlayback({ video_provider: "bunny", video_id: "abc-12345-def" }, {} as NodeJS.ProcessEnv).status).toBe("unconfigured");
    expect(getPlayback({ video_provider: "mux", video_id: "abc-12345-def" }, env).status).toBe("unconfigured");
    expect(getPlayback({ video_provider: "bunny", video_id: "x/../../y?z=1" }, env).status).toBe("unconfigured");
  });
});

describe("resume and navigation", () => {
  const lessons = [{ id: "a" }, { id: "b" }, { id: "c" }];
  const prog = (o: Record<string, boolean>): ProgressMap => new Map(Object.entries(o).map(([k, v]) => [k, { completed: v, position: 0 }]));
  it("resumes the last-touched lesson if unfinished", () => expect(pickResumeLessonId(lessons, prog({ a: true, b: false }), "b")).toBe("b"));
  it("moves on to the first unfinished lesson when the last one is done", () => expect(pickResumeLessonId(lessons, prog({ a: true, b: true }), "b")).toBe("c"));
  it("starts at the beginning for a new student", () => expect(pickResumeLessonId(lessons, prog({}), null)).toBe("a"));
  it("ignores a last-lesson id from another course", () => expect(pickResumeLessonId(lessons, prog({}), "zzz")).toBe("a"));
  it("falls back to the last lesson when everything is complete", () => expect(pickResumeLessonId(lessons, prog({ a: true, b: true, c: true }), "b")).toBe("b"));
  it("handles empty courses", () => expect(pickResumeLessonId([], prog({}), null)).toBeNull());
  it("finds previous and next", () => {
    expect(adjacentLessons(lessons, "b")).toEqual({ prev: { id: "a" }, next: { id: "c" } });
    expect(adjacentLessons(lessons, "a").prev).toBeNull();
    expect(adjacentLessons(lessons, "c").next).toBeNull();
    expect(adjacentLessons(lessons, "nope")).toEqual({ prev: null, next: null });
  });
  it("computes percentages", () => { expect(percent(1, 3)).toBe(33); expect(percent(0, 0)).toBe(0); expect(percent(5, 3)).toBe(100); });
});
