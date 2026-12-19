import type { MetadataRoute } from "next";
import { grades,subjects } from "@/lib/stem/catalog";
import { SITE_URL } from "@/lib/config";
import { getSitemapCourses } from "@/services/course.service";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const courses = await getSitemapCourses();
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/courses`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/resources`, changeFrequency: "weekly", priority: 0.7 },
    ...["/classes","/library","/youtube","/examinations","/virtual-labs","/ai-tutor",...grades.flatMap(g=>["/classes/"+g,...subjects.map(s=>"/classes/"+g+"/"+s.slug)])].map(path=>({url:SITE_URL+path,changeFrequency:"weekly" as const})),
    ...courses.map((c) => ({ url: `${SITE_URL}/courses/${c.slug}`, lastModified: c.updated_at, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
