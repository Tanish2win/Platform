import Link from "next/link";
import { Logo } from "./logo";
import { NewsletterForm } from "./newsletter-form";
import { cacheLife } from "next/cache";
import { CONTACT_EMAIL } from "@/lib/config";

/** Current time is only allowed inside a cached scope under Cache Components. */
async function Year() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-sm text-sm text-muted">Online courses and study resources you can learn from at your own pace.</p>
          <NewsletterForm />
        </div>
        <nav aria-label="Explore" className="space-y-3 text-sm">
          <p className="font-medium">Explore</p>
          <ul className="space-y-2 text-muted">
            <li><Link className="hover:text-ink" href="/courses">All courses</Link></li>
            <li><Link className="hover:text-ink" href="/resources">Free resources</Link></li>
            <li><Link className="hover:text-ink" href="/register">Create an account</Link></li>
            <li><Link className="hover:text-ink" href="/login">Log in</Link></li>
          </ul>
        </nav>
        <div className="space-y-3 text-sm">
          <p className="font-medium">Contact</p>
          {CONTACT_EMAIL
            ? <a className="text-muted hover:text-ink" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            : <p className="text-muted">Contact details coming soon.</p>}
        </div>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto w-full max-w-6xl px-4 py-5 text-xs text-muted">© <Year /> Studybelike. All rights reserved.</p>
      </div>
    </footer>
  );
}
