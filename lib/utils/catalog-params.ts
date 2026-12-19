import { CATALOG_PAGE_SIZE } from "@/lib/config";

export const SORTS = ["popular", "newest", "price-asc", "price-desc"] as const;
export const PRICES = ["all", "free", "under-500", "500-1500", "over-1500"] as const;
export type Sort = (typeof SORTS)[number];
export type PriceFilter = (typeof PRICES)[number];

export type CatalogParams = { q: string; category: string; price: PriceFilter; sort: Sort; page: number };

type Raw = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Strips characters that could alter a PostgREST filter expression or wildcard semantics. */
export function sanitizeSearch(input: string): string {
  return input.replace(/[^\p{L}\p{M}\p{N}\s.'-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

export function parseCatalogParams(raw: Raw): CatalogParams {
  const sort = first(raw.sort) as Sort;
  const price = first(raw.price) as PriceFilter;
  const page = Number.parseInt(first(raw.page), 10);
  const category = first(raw.category);
  return {
    q: sanitizeSearch(first(raw.q)),
    category: /^[a-z0-9]+(-[a-z0-9]+)*$/.test(category) ? category : "",
    price: PRICES.includes(price) ? price : "all",
    sort: SORTS.includes(sort) ? sort : "popular",
    page: Number.isFinite(page) && page >= 1 && page <= 500 ? page : 1,
  };
}

/** Price bounds in paise on the effective (discounted) price. */
export function priceBounds(p: PriceFilter): { min?: number; max?: number } {
  switch (p) {
    case "free": return { min: 0, max: 0 };
    case "under-500": return { min: 1, max: 49_900 };
    case "500-1500": return { min: 50_000, max: 150_000 };
    case "over-1500": return { min: 150_001 };
    default: return {};
  }
}

export function pageRange(page: number, size = CATALOG_PAGE_SIZE): [number, number] {
  return [(page - 1) * size, page * size - 1];
}

export function buildCatalogHref(base: string, p: Partial<CatalogParams>): string {
  const sp = new URLSearchParams();
  if (p.q) sp.set("q", p.q);
  if (p.category) sp.set("category", p.category);
  if (p.price && p.price !== "all") sp.set("price", p.price);
  if (p.sort && p.sort !== "popular") sp.set("sort", p.sort);
  if (p.page && p.page > 1) sp.set("page", String(p.page));
  const s = sp.toString();
  return s ? `${base}?${s}` : base;
}
