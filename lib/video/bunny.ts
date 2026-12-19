import "server-only";
import { createHash } from "node:crypto";

export type Playback =
  | { status: "ready"; src: string }
  | { status: "none" }                              // lesson has no video yet
  | { status: "unconfigured"; reason: string };     // video attached but server isn't set up to play it

const VIDEO_ID = /^[A-Za-z0-9-]{8,64}$/;
const LIBRARY_ID = /^\d{1,12}$/;
export const PLAYBACK_TTL_SECONDS = 4 * 60 * 60; // long enough to finish a lesson; tokens are checked when the player loads

/** Bunny "embed view token": SHA256_HEX(tokenKey + videoId + expires). Pure, so it can be unit-tested. */
export function signEmbedUrl(p: { libraryId: string; tokenKey: string; videoId: string; expires: number }): string {
  const token = createHash("sha256").update(`${p.tokenKey}${p.videoId}${p.expires}`).digest("hex");
  return `https://player.mediadelivery.net/embed/${p.libraryId}/${p.videoId}?token=${token}&expires=${p.expires}`;
}

const nowSeconds = () => Math.floor(Date.now() / 1000);

/** Call ONLY after the caller has been authorised for this lesson. */
export function getPlayback(lesson: { video_provider: string | null; video_id: string | null }, env = process.env, now = nowSeconds()): Playback {
  if (!lesson.video_id) return { status: "none" };
  if (lesson.video_provider !== "bunny") return { status: "unconfigured", reason: "This lesson uses a video provider that isn't supported yet." };
  const libraryId = env.BUNNY_STREAM_LIBRARY_ID, tokenKey = env.BUNNY_STREAM_TOKEN_AUTH_KEY;
  if (!libraryId || !tokenKey) return { status: "unconfigured", reason: "Video playback isn't configured on the server." };
  if (!LIBRARY_ID.test(libraryId) || !VIDEO_ID.test(lesson.video_id)) return { status: "unconfigured", reason: "This lesson's video ID looks invalid." };
  return { status: "ready", src: signEmbedUrl({ libraryId, tokenKey, videoId: lesson.video_id, expires: now + PLAYBACK_TTL_SECONDS }) };
}
