import Link from "next/link";
import { buildCatalogHref, type CatalogParams } from "@/lib/utils/catalog-params";

export function Pagination({ base, params, totalPages }: { base: string; params: CatalogParams; totalPages: number }) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter((p) => p === 1 || p === totalPages || Math.abs(p - params.page) <= 1);
  const item = "inline-flex h-10 min-w-10 items-center justify-center rounded-lg border px-3 text-sm";
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2">
      {params.page > 1 && <Link rel="prev" href={buildCatalogHref(base, { ...params, page: params.page - 1 })} className={`${item} border-line hover:bg-surface`}>Previous</Link>}
      {pages.map((p, i) => (
        <span key={p} className="contents">
          {i > 0 && p - pages[i - 1] > 1 && <span aria-hidden className="px-1 text-muted">…</span>}
          <Link href={buildCatalogHref(base, { ...params, page: p })} aria-current={p === params.page ? "page" : undefined}
            className={`${item} ${p === params.page ? "border-primary bg-primary text-white" : "border-line hover:bg-surface"}`}>{p}</Link>
        </span>
      ))}
      {params.page < totalPages && <Link rel="next" href={buildCatalogHref(base, { ...params, page: params.page + 1 })} className={`${item} border-line hover:bg-surface`}>Next</Link>}
    </nav>
  );
}
