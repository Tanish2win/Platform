import { Download, FileText, ExternalLink } from "lucide-react";
import { formatBytes, kindLabel } from "@/lib/utils/format";
import type { PublicResource } from "@/types/db";

export function ResourceList({ resources }: { resources: PublicResource[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {resources.map((r) => {
        const external = r.kind === "link" || r.kind === "video_ref";
        return (
          <li key={r.id} className="flex items-start gap-3 rounded-2xl border border-line p-4">
            <FileText size={22} aria-hidden className="mt-0.5 shrink-0 text-primary" />
            <div className="min-w-0 flex-1 space-y-1">
              <h3 className="font-medium leading-snug">{r.title}</h3>
              {r.description && <p className="line-clamp-2 text-sm text-muted">{r.description}</p>}
              <p className="text-xs text-muted">{[kindLabel[r.kind], r.category?.name, formatBytes(r.file_size)].filter(Boolean).join(" · ")}</p>
            </div>
            <a href={`/api/resources/${r.id}/download`} rel="nofollow"
              aria-label={`${external ? "Open" : "Download"} ${r.title}`}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-medium hover:bg-surface">
              {external ? <ExternalLink size={16} aria-hidden /> : <Download size={16} aria-hidden />}
              {external ? "Open" : "Download"}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
