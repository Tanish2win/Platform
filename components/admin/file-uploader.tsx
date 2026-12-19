"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { requestUploadAction } from "@/app/admin/resources/actions";
import { checkUpload } from "@/lib/admin/uploads";
import { formatBytes } from "@/lib/utils/format";

type Props = {
  kind: "resource" | "media";
  accept: string;
  label: string;
  /** Hidden input names that receive the result, so the surrounding form submits them. */
  pathName: string; sizeName?: string; mimeName?: string;
  initialPath?: string | null;
  onKind?: (kind: string) => void;
};

/** Uploads straight from the browser to Supabase Storage using a short-lived signed token. */
export function FileUploader({ kind, accept, label, pathName, sizeName, mimeName, initialPath, onKind }: Props) {
  const [path, setPath] = useState(initialPath ?? "");
  const [size, setSize] = useState("");
  const [mime, setMime] = useState("");
  const [name, setName] = useState(initialPath ? initialPath.split("/").pop() ?? "" : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError("");
    const pre = checkUpload(kind, file.name, file.size, "preview");
    if (!pre.ok) { setError(pre.error); return; }
    setBusy(true);
    try {
      const ticket = await requestUploadAction({ kind, filename: file.name, size: file.size, contentType: file.type || "application/octet-stream" });
      if (!ticket.ok) { setError(ticket.error); return; }
      const { error: upErr } = await createClient().storage.from(ticket.bucket).uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: file.type || undefined });
      if (upErr) { setError("Upload failed. Please try again."); return; }
      setPath(ticket.path); setSize(String(file.size)); setMime(file.type); setName(file.name);
      if (ticket.resourceKind) onKind?.(ticket.resourceKind);
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <span className="text-sm font-medium">{label}</span>
      <input type="hidden" name={pathName} value={path} />
      {sizeName && <input type="hidden" name={sizeName} value={size} />}
      {mimeName && <input type="hidden" name={mimeName} value={mime} />}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} onClick={() => input.current?.click()}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface disabled:opacity-60">
          <Upload size={16} aria-hidden />{busy ? "Uploading…" : path ? "Replace file" : "Choose file"}
        </button>
        <input ref={input} type="file" accept={accept} className="sr-only" tabIndex={-1} aria-label={label} onChange={(e) => onFile(e.target.files?.[0])} />
        {path && !busy && <span className="text-sm text-muted">{name}{size ? ` (${formatBytes(Number(size))})` : ""}</span>}
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
