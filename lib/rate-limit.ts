import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const limiters = new Map<string, Ratelimit>();
let warned = false;

/**
 * Sliding-window limit per key. Returns true when the request may proceed.
 * Needs UPSTASH_REDIS_REST_URL/TOKEN: serverless functions share no memory, so an in-process counter would be useless.
 * Without them it fails OPEN (so local development works) and logs a warning in production.
 */
export async function allow(name: string, key: string, requests: number, windowSeconds: number, strict = false): Promise<boolean> {
  const url = process.env.UPSTASH_REDIS_REST_URL, token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    if (process.env.NODE_ENV === "production" && !warned) { warned = true; console.warn("[rate-limit] Upstash is not configured: rate limiting is DISABLED."); }
    return !strict;
  }
  const id = `${name}:${requests}:${windowSeconds}`;
  let rl = limiters.get(id);
  if (!rl) {
    rl = new Ratelimit({ redis: new Redis({ url, token }), limiter: Ratelimit.slidingWindow(requests, `${windowSeconds} s`), prefix: `sb:${name}`, analytics: false });
    limiters.set(id, rl);
  }
  try { return (await rl.limit(key)).success; }
  catch (e) { console.error("[rate-limit]", e instanceof Error ? e.message : e); return !strict; } // never lock students out if Redis blips
}
