import type { Metadata } from "next";
import { StemTiles } from "@/components/stem-shell";
import { Hero } from "@/components/home/hero";
import {
  Categories, FeaturedCourses, PopularCourses, RecentCourses, FreeResources, WhyChooseUs, Testimonials, Faqs,
} from "@/components/home/sections";
import { SITE_NAME, SITE_URL } from "@/lib/config";

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} | Online courses and study resources` },
  description: "Learn with recorded video lessons, downloadable study materials and progress tracking.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const orgLd = { "@context": "https://schema.org", "@type": "Organization", name: SITE_NAME, url: SITE_URL };
  return (
    <>
      <Hero />
      <StemTiles />
      <Categories />
      <FeaturedCourses />
      <PopularCourses />
      <RecentCourses />
      <FreeResources />
      <WhyChooseUs />
      <Testimonials />
      <Faqs />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
