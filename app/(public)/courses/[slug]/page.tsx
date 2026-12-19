import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookOpen, Clock, Globe, BarChart3, Check, FileText } from "lucide-react";
import { CourseThumbnail } from "@/components/courses/thumbnail";
import { Price } from "@/components/courses/price";
import { Curriculum } from "@/components/courses/curriculum";
import { Suspense } from "react";
import { EnrollSection, EnrollSkeleton } from "@/components/courses/enroll-section";
import { getCourseDetail, getSitemapCourses } from "@/services/course.service";
import { SITE_NAME, SITE_URL } from "@/lib/config";
import { publicFileUrl } from "@/lib/supabase/public";
import { formatDuration, kindLabel, levelLabel } from "@/lib/utils/format";

export async function generateStaticParams() {
  const courses = await getSitemapCourses();
  // Cache Components needs at least one param; an unknown slug resolves to notFound().
  return courses.length ? courses.map((c) => ({ slug: c.slug })) : [{ slug: "not-found" }];
}

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCourseDetail(slug);
  if (!data) return { title: "Course not found", robots: { index: false } };
  const { course } = data;
  const image = publicFileUrl("course-media", course.thumbnail_path);
  return {
    title: course.title,
    description: course.short_description ?? undefined,
    alternates: { canonical: `/courses/${course.slug}` },
    openGraph: { type: "website", title: course.title, description: course.short_description ?? undefined, images: image ? [image] : undefined },
    twitter: { card: image ? "summary_large_image" : "summary" },
  };
}

export default async function CoursePage({ params }: PageProps<"/courses/[slug]">) {
  const { slug } = await params;
  const data = await getCourseDetail(slug);
  if (!data) notFound();
  const { course, includedResources, faqs } = data;

  const lessons = course.modules.flatMap((m) => m.lessons.filter((l) => l.is_published));
  const instructors = [...course.instructors].sort((a, b) => a.sort_order - b.sort_order).flatMap((i) => (i.instructor ? [i.instructor] : []));
  const free = course.effective_price_paise === 0;

  const ld = {
    "@context": "https://schema.org", "@type": "Course", name: course.title,
    description: course.short_description ?? course.description ?? undefined,
    url: `${SITE_URL}/courses/${course.slug}`,
    provider: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    inLanguage: course.language,
    offers: { "@type": "Offer", priceCurrency: "INR", price: (course.effective_price_paise / 100).toFixed(2), availability: "https://schema.org/InStock", url: `${SITE_URL}/courses/${course.slug}` },
  };

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-10 lg:grid-cols-[1fr_360px]">
      <div className="min-w-0 space-y-10">
        <header className="space-y-4">
          {course.category && <p className="text-sm font-medium text-primary">{course.category.name}</p>}
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{course.title}</h1>
          {course.short_description && <p className="text-lg text-muted">{course.short_description}</p>}
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
            {course.duration_minutes > 0 && <li className="flex items-center gap-1.5"><Clock size={16} aria-hidden />{formatDuration(course.duration_minutes)}</li>}
            <li className="flex items-center gap-1.5"><BookOpen size={16} aria-hidden />{lessons.length} {lessons.length === 1 ? "lesson" : "lessons"}</li>
            <li className="flex items-center gap-1.5"><BarChart3 size={16} aria-hidden />{levelLabel[course.level]}</li>
            <li className="flex items-center gap-1.5"><Globe size={16} aria-hidden />{course.language}</li>
          </ul>
        </header>

        {course.description && <Section title="About this course"><p className="whitespace-pre-line text-muted">{course.description}</p></Section>}

        {course.learning_outcomes.length > 0 && (
          <Section title="What you will learn">
            <ul className="grid gap-2 sm:grid-cols-2">
              {course.learning_outcomes.map((o) => <li key={o} className="flex gap-2 text-sm"><Check size={18} aria-hidden className="mt-0.5 shrink-0 text-accent" />{o}</li>)}
            </ul>
          </Section>
        )}

        <Section title="Curriculum"><Curriculum modules={course.modules} /></Section>

        {includedResources.length > 0 && (
          <Section title="Included resources">
            <ul className="space-y-2">
              {includedResources.map((r, i) => (
                <li key={`${r.title}-${i}`} className="flex items-center gap-3 text-sm"><FileText size={18} aria-hidden className="text-primary" />{r.title}<span className="text-xs text-muted">{kindLabel[r.kind]}</span></li>
              ))}
            </ul>
          </Section>
        )}

        {course.prerequisites.length > 0 && (
          <Section title="Prerequisites"><ul className="list-disc space-y-1 pl-5 text-sm text-muted">{course.prerequisites.map((p) => <li key={p}>{p}</li>)}</ul></Section>
        )}

        {instructors.length > 0 && (
          <Section title={instructors.length > 1 ? "Instructors" : "Instructor"}>
            <ul className="space-y-4">
              {instructors.map((i) => (
                <li key={i.name} className="space-y-1">
                  <p className="font-medium">{i.name}</p>
                  {i.headline && <p className="text-sm text-muted">{i.headline}</p>}
                  {i.bio && <p className="text-sm text-muted">{i.bio}</p>}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {faqs.length > 0 && (
          <Section title="Frequently asked questions">
            <div className="divide-y divide-line rounded-2xl border border-line">
              {faqs.map((f) => (
                <details key={f.id} className="p-4"><summary className="cursor-pointer list-none font-medium marker:hidden">{f.question}</summary><p className="mt-2 text-sm text-muted">{f.answer}</p></details>
              ))}
            </div>
          </Section>
        )}
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="space-y-4 rounded-2xl border border-line bg-bg p-4 shadow-sm">
          <CourseThumbnail path={course.thumbnail_path} title={course.title} priority sizes="(min-width: 1024px) 360px, 100vw" />
          <div className="space-y-4 px-1 pb-1">
            <Price regular={course.price_paise} effective={course.effective_price_paise} size="lg" />
            <Suspense fallback={<EnrollSkeleton />}><EnrollSection courseId={course.id} slug={course.slug} free={free} /></Suspense>
          </div>
        </div>
      </aside>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="space-y-4"><h2 className="text-xl font-semibold">{title}</h2>{children}</section>;
}
