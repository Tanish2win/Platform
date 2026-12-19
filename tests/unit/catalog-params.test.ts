import { describe, expect, it } from "vitest";
import { buildCatalogHref, pageRange, parseCatalogParams, priceBounds, sanitizeSearch } from "@/lib/utils/catalog-params";

describe("sanitizeSearch", () => {
  it("removes characters that could alter a PostgREST filter", () => {
    expect(sanitizeSearch("a),title.eq.x")).toBe("a title.eq.x");
    expect(sanitizeSearch("100%*(x)\\")).toBe("100 x");
  });
  it("keeps letters, numbers, spaces, dots, apostrophes and hyphens (incl. non-Latin)", () => {
    expect(sanitizeSearch("  Class 10  maths's-notes ")).toBe("Class 10 maths's-notes");
    expect(sanitizeSearch("गणित कक्षा 10")).toBe("गणित कक्षा 10");
  });
  it("caps the length", () => expect(sanitizeSearch("a".repeat(200)).length).toBe(60));
});

describe("parseCatalogParams", () => {
  it("applies defaults for empty input", () => {
    expect(parseCatalogParams({})).toEqual({ q: "", category: "", price: "all", sort: "popular", page: 1 });
  });
  it("rejects unknown sort/price and malformed category", () => {
    const p = parseCatalogParams({ sort: "drop table", price: "cheap", category: "Bad Slug!" });
    expect(p).toMatchObject({ sort: "popular", price: "all", category: "" });
  });
  it("handles arrays and bad page numbers", () => {
    expect(parseCatalogParams({ q: ["python", "x"], page: "-3" })).toMatchObject({ q: "python", page: 1 });
    expect(parseCatalogParams({ page: "abc" }).page).toBe(1);
    expect(parseCatalogParams({ page: "99999" }).page).toBe(1);
    expect(parseCatalogParams({ page: "3" }).page).toBe(3);
  });
});

describe("priceBounds / pageRange / buildCatalogHref", () => {
  it("maps price filters to paise bounds on the effective price", () => {
    expect(priceBounds("free")).toEqual({ min: 0, max: 0 });
    expect(priceBounds("under-500")).toEqual({ min: 1, max: 49_900 });
    expect(priceBounds("over-1500")).toEqual({ min: 150_001 });
    expect(priceBounds("all")).toEqual({});
  });
  it("computes inclusive row ranges", () => {
    expect(pageRange(1)).toEqual([0, 11]);
    expect(pageRange(3)).toEqual([24, 35]);
  });
  it("omits defaults from URLs", () => {
    expect(buildCatalogHref("/courses", { q: "", price: "all", sort: "popular", page: 1 })).toBe("/courses");
    expect(buildCatalogHref("/courses", { q: "py", category: "programming", price: "free", sort: "newest", page: 2 }))
      .toBe("/courses?q=py&category=programming&price=free&sort=newest&page=2");
  });
});
