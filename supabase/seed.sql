-- SAMPLE CONTENT for development and design review. Replace or delete via the admin dashboard
-- (Phase 3) before launch. It contains no testimonials, ratings, or institutional claims.
insert into public.categories (id, name, slug, description, sort_order) values
 ('c0000000-0000-0000-0000-000000000001','School subjects','school-subjects','Concept clarity and exam revision for school students.',1),
 ('c0000000-0000-0000-0000-000000000002','Programming','programming','Learn to code from the basics.',2),
 ('c0000000-0000-0000-0000-000000000003','Languages','languages','Speaking, writing and communication skills.',3),
 ('c0000000-0000-0000-0000-000000000004','Exam preparation','exam-preparation','Structured prep for competitive exams.',4)
on conflict do nothing;

insert into public.instructors (id, name, headline, bio) values
 ('d0000000-0000-0000-0000-000000000001','Your instructor name','Edit this profile in the admin dashboard','Replace this placeholder with the real instructor biography.')
on conflict do nothing;

insert into public.courses (id, title, slug, short_description, description, category_id, level, language, duration_minutes,
  price_paise, discount_price_paise, learning_outcomes, prerequisites, status, is_featured) values
 ('e0000000-0000-0000-0000-000000000001','Class 10 Mathematics: Complete Revision','class-10-mathematics-revision',
  'Chapter-wise revision with solved examples and practice sets.',
  'A structured revision of the full Class 10 mathematics syllabus. Each chapter has concept videos, solved examples and a downloadable practice set.',
  'c0000000-0000-0000-0000-000000000001','intermediate','English',540,99900,69900,
  array['Revise every chapter in a clear order','Solve board-style problems step by step','Spot common mistakes before the exam'],
  array['Class 9 mathematics basics'],'published',true),
 ('e0000000-0000-0000-0000-000000000002','Python for Beginners','python-for-beginners',
  'Write your first programs and understand how code works.',
  'A gentle introduction to Python. You will learn variables, loops, functions and files, and finish with a small project.',
  'c0000000-0000-0000-0000-000000000002','beginner','English',420,149900,null,
  array['Write and run Python programs','Use loops, functions and lists confidently','Build a small command-line project'],
  array['A computer with internet access'],'published',true),
 ('e0000000-0000-0000-0000-000000000003','Spoken English Foundations','spoken-english-foundations',
  'Build speaking confidence with daily practice routines.',
  'Practical lessons on pronunciation, everyday conversation and fluency habits you can use from day one.',
  'c0000000-0000-0000-0000-000000000003','beginner','English',300,0,null,
  array['Hold simple conversations in English','Improve pronunciation of common sounds','Build a daily speaking habit'],
  array[]::text[],'published',false),
 ('e0000000-0000-0000-0000-000000000004','Quantitative Aptitude Starter Pack','quantitative-aptitude-starter',
  'Core arithmetic and reasoning topics for entrance exams.',
  'Percentages, ratios, time and work, and more, taught with shortcuts and timed practice.',
  'c0000000-0000-0000-0000-000000000004','all_levels','English',480,79900,null,
  array['Solve common aptitude question types faster','Use shortcuts without losing accuracy'],
  array[]::text[],'published',false)
on conflict do nothing;

insert into public.course_instructors (course_id, instructor_id) select id, 'd0000000-0000-0000-0000-000000000001' from public.courses on conflict do nothing;

insert into public.modules (id, course_id, title, position) values
 ('f0000000-0000-0000-0000-000000000001','e0000000-0000-0000-0000-000000000002','Getting started',1),
 ('f0000000-0000-0000-0000-000000000002','e0000000-0000-0000-0000-000000000002','Control flow and functions',2),
 ('f0000000-0000-0000-0000-000000000003','e0000000-0000-0000-0000-000000000001','Real numbers and polynomials',1)
on conflict do nothing;
insert into public.lessons (module_id, title, description, position, duration_seconds, is_free_preview) values
 ('f0000000-0000-0000-0000-000000000001','Installing Python and running code','Set up your tools.',1,600,true),
 ('f0000000-0000-0000-0000-000000000001','Variables and data types','Numbers, text and booleans.',2,900,true),
 ('f0000000-0000-0000-0000-000000000002','If statements','Making decisions in code.',1,780,false),
 ('f0000000-0000-0000-0000-000000000002','Loops','Repeating work with for and while.',2,840,false),
 ('f0000000-0000-0000-0000-000000000002','Writing functions','Reusing code.',3,900,false),
 ('f0000000-0000-0000-0000-000000000003','Euclid''s division lemma','Concept and worked examples.',1,1020,true),
 ('f0000000-0000-0000-0000-000000000003','Zeros of a polynomial','Graphs and relationships.',2,1140,false);

insert into public.faqs (question, answer, sort_order) values
 ('How do I access a course after buying it?','Log in and open My courses from your dashboard. Your course appears there as soon as payment is confirmed.',1),
 ('Can I download the study materials?','Yes. Materials attached to a course you own can be downloaded from the lesson page or from My resources.',2),
 ('Are there free resources?','Yes. Browse the Resources page for notes and worksheets that anyone can download.',3),
 ('What if I have a problem with a payment?','Contact us from the footer link with your order number and we will look into it.',4);

insert into public.resources (title, description, kind, external_url, category_id, visibility, is_published) values
 ('Study planner template (sample link)','A sample external link to show how free resources appear. Replace in admin.','link','https://example.com','c0000000-0000-0000-0000-000000000001','public',true);
