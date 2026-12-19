import { Search } from "lucide-react";

export function Hero() {
  return (
    <section className="border-b border-line bg-surface">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 md:py-24">
        <div className="max-w-2xl space-y-6">
          <h1 className="text-4xl font-semibold tracking-tight text-navy md:text-5xl">
            Build your future in STEM.
          </h1>
          <p className="text-lg text-muted">
            Classes 9–12 · Explore science, mathematics and technology through video lessons, practice tests and official study resources.
          </p>
          <form action="/courses" role="search" className="flex max-w-xl gap-2">
            <label htmlFor="hero-search" className="sr-only">Search courses</label>
            <div className="relative flex-1">
              <Search size={18} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input id="hero-search" name="q" type="search" placeholder="Search courses, e.g. Python or Mathematics" maxLength={60}
                className="h-12 w-full rounded-lg border border-line bg-bg pl-10 pr-3 text-base" />
            </div>
            <button type="submit" className="h-12 rounded-lg bg-primary px-6 text-base font-medium text-white hover:bg-primary-hover">Search</button>
          </form>
        </div>
      </div>
    </section>
  );
}
