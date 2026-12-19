export type CourseCard = {
  id: string; title: string; slug: string; short_description: string | null;
  thumbnail_path: string | null; price_paise: number; discount_price_paise: number | null;
  effective_price_paise: number; level: string; language: string; duration_minutes: number;
  enrollment_count: number; is_featured: boolean;
  category: { name: string; slug: string } | null;
  course_instructors: { sort_order: number; instructor: { name: string } | null }[];
};

export type Lesson = {
  id: string; title: string; description: string | null; position: number;
  duration_seconds: number; is_free_preview: boolean; is_published: boolean;
};
export type Module = { id: string; title: string; position: number; lessons: Lesson[] };

export type CourseDetail = CourseCard & {
  description: string | null; learning_outcomes: string[]; prerequisites: string[];
  published_at: string | null; updated_at: string;
  instructors: { sort_order: number; instructor: { name: string; headline: string | null; bio: string | null } | null }[];
  modules: Module[];
};

export type Category = { id: string; name: string; slug: string; description: string | null };
export type Faq = { id: string; question: string; answer: string };
export type Testimonial = { id: string; author_name: string; author_title: string | null; quote: string };
export type PublicResource = {
  id: string; title: string; description: string | null; kind: string; file_size: number | null;
  created_at: string; category: { name: string; slug: string } | null;
};
