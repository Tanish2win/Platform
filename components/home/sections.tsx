import Link from "next/link";
import { ArrowRight, BarChart3, Download, MonitorPlay, Gift } from "lucide-react";
import { CourseGrid } from "@/components/courses/course-grid";
import { ResourceList } from "@/components/courses/resource-list";
import { getFeaturedCourses, getPopularCourses, getRecentCourses } from "@/services/course.service";
import { getCategories, getFreeResources, getSiteFaqs, getTestimonials } from "@/services/content.service";

function Section({ title, href, linkLabel = "View all", children }: { title: string; href?: string; linkLabel?: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto w-full max-w-6xl space-y-6 px-4 pt-14">
      <div className="flex items-end justify-between gap-4">
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        {href && <Link href={href} className="flex items-center gap-1 text-sm font-medium text-primary hover:underline">{linkLabel}<ArrowRight size={16} aria-hidden /></Link>}
      </div>
      {children}
    </section>
  );
}

export async function Categories() {
  const cats = await getCategories();
  if (!cats.length) return null;
  return (
    <Section title="Browse by subject">
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cats.map((c) => (
          <li key={c.id}>
            <Link href={`/courses?category=${c.slug}`} className="flex h-full flex-col gap-1 rounded-2xl border border-line p-4 hover:border-primary hover:bg-surface">
              <span className="font-semibold">{c.name}</span>
              {c.description && <span className="line-clamp-2 text-sm text-muted">{c.description}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export async function FeaturedCourses() {
  const courses = await getFeaturedCourses(4);
  if (!courses.length) return null;
  return <Section title="Featured courses" href="/courses"><CourseGrid courses={courses} priorityCount={4} /></Section>;
}
export async function PopularCourses() {
  const courses = await getPopularCourses(4);
  if (!courses.length) return null;
  return <Section title="Popular courses" href="/courses?sort=popular"><CourseGrid courses={courses} /></Section>;
}
export async function RecentCourses() {
  const courses = await getRecentCourses(4);
  if (!courses.length) return null;
  return <Section title="Recently added" href="/courses?sort=newest"><CourseGrid courses={courses} /></Section>;
}

export async function FreeResources() {
  const resources = await getFreeResources({ limit: 4 });
  if (!resources.length) return null;
  return <Section title="Free learning resources" href="/resources"><ResourceList resources={resources} /></Section>;
}

const reasons = [
  { icon: MonitorPlay, title: "Learn from anywhere", body: "Recorded lessons work on your phone, tablet or laptop, so you study when it suits you." },
  { icon: Download, title: "Study materials included", body: "Download notes, worksheets and slides that come with your courses." },
  { icon: BarChart3, title: "Track your progress", body: "Pick up where you left off and see how far you have come in each course." },
  { icon: Gift, title: "Free resources", body: "Browse notes and worksheets that anyone can download, no purchase needed." },
];
export function WhyChooseUs() {
  return (
    <Section title="Why learn with Studybelike">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {reasons.map(({ icon: Icon, title, body }) => (
          <li key={title} className="space-y-2 rounded-2xl bg-surface p-5">
            <Icon size={22} aria-hidden className="text-primary" />
            <h3 className="font-semibold">{title}</h3>
            <p className="text-sm text-muted">{body}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** Renders only real, published testimonials. Nothing is shown until some exist. */
export async function Testimonials() {
  const items = await getTestimonials();
  if (!items.length) return null;
  return (
    <Section title="What students say">
      <ul className="grid gap-4 md:grid-cols-3">
        {items.map((t) => (
          <li key={t.id}>
            <figure className="h-full space-y-3 rounded-2xl border border-line p-5">
              <blockquote className="text-sm">“{t.quote}”</blockquote>
              <figcaption className="text-sm"><span className="font-medium">{t.author_name}</span>{t.author_title && <span className="text-muted"> · {t.author_title}</span>}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export async function Faqs() {
  const faqs = await getSiteFaqs();
  if (!faqs.length) return null;
  const jsonLd = {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
  return (
    <Section title="Frequently asked questions">
      <div className="divide-y divide-line rounded-2xl border border-line">
        {faqs.map((f) => (
          <details key={f.id} className="group p-5">
            <summary className="cursor-pointer list-none font-medium marker:hidden">{f.question}</summary>
            <p className="mt-2 text-sm text-muted">{f.answer}</p>
          </details>
        ))}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </Section>
  );
}
