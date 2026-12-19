import Link from "next/link";
import type { Category } from "@/types/db";
import type { CatalogParams } from "@/lib/utils/catalog-params";

const sortLabels = { popular: "Most popular", newest: "Newest", "price-asc": "Price: low to high", "price-desc": "Price: high to low" };
const priceLabels = { all: "Any price", free: "Free", "under-500": "Under ₹500", "500-1500": "₹500 to ₹1,500", "over-1500": "Over ₹1,500" };
const sel = "h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm";

/** Plain GET form: works without JavaScript and keeps filters in shareable URLs. */
export function CatalogFilters({ params, categories }: { params: CatalogParams; categories: Category[] }) {
  return (
    <form action="/courses" role="search" className="grid gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
      <div className="space-y-1 sm:col-span-2 lg:col-span-1">
        <label htmlFor="f-q" className="text-xs font-medium text-muted">Search</label>
        <input id="f-q" name="q" type="search" defaultValue={params.q} maxLength={60} placeholder="Course name" className={sel} />
      </div>
      <div className="space-y-1">
        <label htmlFor="f-category" className="text-xs font-medium text-muted">Category</label>
        <select id="f-category" name="category" defaultValue={params.category} className={sel}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
      </div>
      <div className="space-y-1">
        <label htmlFor="f-price" className="text-xs font-medium text-muted">Price</label>
        <select id="f-price" name="price" defaultValue={params.price} className={sel}>
          {Object.entries(priceLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <div className="space-y-1">
        <label htmlFor="f-sort" className="text-xs font-medium text-muted">Sort by</label>
        <select id="f-sort" name="sort" defaultValue={params.sort} className={sel}>
          {Object.entries(sortLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <div className="flex items-end gap-2">
        <button type="submit" className="h-10 rounded-lg bg-primary px-5 text-sm font-medium text-white hover:bg-primary-hover">Apply</button>
        <Link href="/courses" className="flex h-10 items-center px-2 text-sm text-primary hover:underline">Reset</Link>
      </div>
    </form>
  );
}
