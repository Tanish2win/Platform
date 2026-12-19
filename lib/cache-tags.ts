/** Cache tags for public content. Admin mutations call revalidateTag() with these. */
export const TAGS = {
  courses: "courses",
  categories: "categories",
  resources: "resources",
  site: "site",
} as const;
