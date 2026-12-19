"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/browser";
import { setAvatarAction } from "@/app/dashboard/settings/actions";

const OK = ["image/jpeg", "image/png", "image/webp"];
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export function AvatarUploader({ userId, currentUrl, name }: { userId: string; currentUrl: string | null; name: string }) {
  const [url, setUrl] = useState(currentUrl);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function onFile(file?: File) {
    if (!file) return;
    if (!OK.includes(file.type)) return setMsg({ ok: false, text: "Use a JPG, PNG or WebP image." });
    if (file.size > 2 * 1024 * 1024) return setMsg({ ok: false, text: "Pictures must be 2 MB or smaller." });
    setBusy(true); setMsg(null);
    const path = `${userId}/avatar-${Date.now()}.${EXT[file.type]}`;
    const supabase = createClient();
    const { error } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type });
    if (error) { setBusy(false); return setMsg({ ok: false, text: "Upload failed. Please try again." }); }
    const r = await setAvatarAction(path);
    setBusy(false);
    if (r.error) return setMsg({ ok: false, text: r.error });
    setUrl(supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl);
    setMsg({ ok: true, text: "Profile picture updated." });
    if (input.current) input.current.value = "";
  }

  return (
    <div className="flex items-center gap-4">
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full bg-primary/10">
        {url ? <Image src={url} alt="Your profile picture" fill sizes="64px" className="object-cover" />
          : <span aria-hidden className="flex h-full w-full items-center justify-center text-xl font-semibold text-primary">{name.trim().charAt(0).toUpperCase() || "S"}</span>}
      </div>
      <div className="space-y-1">
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface disabled:opacity-60">{busy ? "Uploading…" : "Change picture"}</button>
        <input ref={input} type="file" accept={OK.join(",")} className="sr-only" tabIndex={-1} aria-label="Choose a profile picture" onChange={(e) => onFile(e.target.files?.[0])} />
        {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-success" : "text-danger"}`}>{msg.text}</p>}
      </div>
    </div>
  );
}
