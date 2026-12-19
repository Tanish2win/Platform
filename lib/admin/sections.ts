/** Config-driven definition of the simple "site content" tables managed under /admin/site. */
export type FieldType = "text" | "textarea" | "number" | "checkbox" | "slug";
export type Field = { name: string; label: string; type: FieldType; required?: boolean; max?: number; hint?: string };
export type Section = {
  key: string; table: string; title: string; description: string;
  fields: Field[]; primary: string; secondary?: string;
  publishField?: string;                         // checkbox column that controls visibility
  tags: ("courses" | "categories" | "site")[];   // public caches to expire after a change
  orderBy: string;
};

export const SECTIONS: Record<string, Section> = {
  categories: {
    key: "categories", table: "categories", title: "Categories", description: "Subjects used to group courses and resources.",
    primary: "name", secondary: "description", tags: ["categories", "courses"], orderBy: "sort_order",
    fields: [
      { name: "name", label: "Name", type: "text", required: true, max: 80 },
      { name: "slug", label: "URL slug", type: "slug", hint: "Leave blank to generate from the name." },
      { name: "description", label: "Description", type: "textarea", max: 300 },
      { name: "sort_order", label: "Order", type: "number", hint: "Lower numbers appear first." },
    ],
  },
  instructors: {
    key: "instructors", table: "instructors", title: "Instructors", description: "People shown as course instructors.",
    primary: "name", secondary: "headline", tags: ["courses"], orderBy: "name",
    fields: [
      { name: "name", label: "Name", type: "text", required: true, max: 100 },
      { name: "headline", label: "Headline", type: "text", max: 160 },
      { name: "bio", label: "Biography", type: "textarea", max: 3000 },
    ],
  },
  faqs: {
    key: "faqs", table: "faqs", title: "FAQs", description: "Questions shown on the homepage.",
    primary: "question", secondary: "answer", publishField: "is_published", tags: ["site"], orderBy: "sort_order",
    fields: [
      { name: "question", label: "Question", type: "text", required: true, max: 240 },
      { name: "answer", label: "Answer", type: "textarea", required: true, max: 2000 },
      { name: "sort_order", label: "Order", type: "number" },
      { name: "is_published", label: "Show on the website", type: "checkbox" },
    ],
  },
  testimonials: {
    key: "testimonials", table: "testimonials", title: "Testimonials", description: "Publish only real feedback you have permission to use.",
    primary: "author_name", secondary: "quote", publishField: "is_published", tags: ["site"], orderBy: "sort_order",
    fields: [
      { name: "author_name", label: "Student name", type: "text", required: true, max: 100 },
      { name: "author_title", label: "Title or class", type: "text", max: 120 },
      { name: "quote", label: "Quote", type: "textarea", required: true, max: 1000 },
      { name: "sort_order", label: "Order", type: "number" },
      { name: "is_published", label: "Show on the website", type: "checkbox" },
    ],
  },
  announcements: {
    key: "announcements", table: "announcements", title: "Announcements", description: "Messages shown to students in their dashboard.",
    primary: "title", secondary: "body", publishField: "is_published", tags: ["site"], orderBy: "created_at",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 160 },
      { name: "body", label: "Message", type: "textarea", required: true, max: 3000 },
      { name: "is_published", label: "Visible to students", type: "checkbox" },
    ],
  },
};
