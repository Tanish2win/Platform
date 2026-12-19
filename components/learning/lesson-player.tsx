"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

type Props = { src: string; title: string; lessonId: string; startAt: number; completed: boolean };

function send(body: Record<string, unknown>, beacon = false) {
  const json = JSON.stringify(body);
  if (beacon && "sendBeacon" in navigator) { navigator.sendBeacon("/api/progress", new Blob([json], { type: "application/json" })); return; }
  void fetch("/api/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: json, keepalive: true }).catch(() => {});
}

/**
 * Bunny iframe + player.js: resumes from the saved position, saves progress every ~15s, on pause and when the tab
 * is hidden, and marks the lesson complete when the video ends. Saves are best-effort: a failed save never interrupts playback.
 */
export function LessonPlayer({ src, title, lessonId, startAt, completed }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const router = useRouter();

  useEffect(() => {
    let active = true;
    let position = 0, lastSent = 0, finished = completed;
    const save = (beacon = false) => { if (position > 0 && !finished) send({ lessonId, position }, beacon); };
    const onHide = () => { if (document.visibilityState === "hidden") save(true); };
    document.addEventListener("visibilitychange", onHide);

    (async () => {
      const { default: playerjs } = await import("player.js"); // touches window, so load it in the browser only
      if (!active || !frame.current) return;
      const player = new playerjs.Player(frame.current);
      player.on("ready", () => { if (active && startAt > 5 && !completed) player.setCurrentTime(startAt); });
      player.on("timeupdate", ({ seconds }) => {
        if (!active) return;
        position = Math.floor(seconds);
        if (Date.now() - lastSent > 15_000) { lastSent = Date.now(); save(); }
      });
      player.on("pause", () => active && save());
      player.on("ended", () => {
        if (!active) return;
        finished = true;
        send({ lessonId, position: 0, completed: true });
        setTimeout(() => router.refresh(), 600); // refresh the sidebar ticks after the save lands
      });
    })();

    return () => { active = false; document.removeEventListener("visibilitychange", onHide); save(true); };
  }, [lessonId, startAt, completed, router]);

  return (
    <iframe ref={frame} src={src} title={title} loading="lazy" allowFullScreen
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      className="aspect-video w-full rounded-xl border border-line bg-black" />
  );
}
