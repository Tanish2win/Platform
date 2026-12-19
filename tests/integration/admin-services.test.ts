import { createClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { couponSchema, courseSchema, lessonSchema, moduleSchema, resourceSchema } from "@/lib/validations/admin";
import * as courses from "@/services/admin/courses";
import * as coupons from "@/services/admin/coupons";
import * as resources from "@/services/admin/resources";
import * as content from "@/services/admin/content";
import { setStudentStatus } from "@/services/admin/students";

// Runs only when pointed at a scratch database (see README). Never run against production.
const URL = process.env.TEST_SUPABASE_URL, SVC = process.env.TEST_SERVICE_KEY, ANON = process.env.TEST_ANON_KEY;
const d = URL && SVC && ANON ? describe : describe.skip;

const ADMIN = "00000000-0000-0000-0000-0000000000a1", ALICE = "00000000-0000-0000-0000-0000000000b1";
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const slug = () => `t-${Math.random().toString(36).slice(2, 8)}`;

function courseInput(over: Record<string, unknown> = {}) {
  const r = courseSchema.safeParse({
    title: "Test course", slug: slug(), level: "beginner", language: "English", duration_minutes: "0",
    price: "", price_paise: "499", discount_price_paise: "", status: "draft", learning_outcomes: "A\nB\nA", prerequisites: "",
    instructor_ids: [], ...over,
  });
  if (!r.success) throw new Error(JSON.stringify(r.error.issues));
  return r.data;
}

d("admin services (real Postgres + RLS)", () => {
  // describe.skip still runs this body, so use placeholders (never used when skipped) instead of throwing.
  const db = createClient(URL ?? "http://localhost:0", SVC ?? "unused", opts);
  const anon = createClient(URL ?? "http://localhost:0", ANON ?? "unused", opts);

  beforeAll(async () => {
    await db.from("resources").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  });

  describe("validation", () => {
    it("converts rupees to paise and de-duplicates list fields", () => {
      const c = courseInput({ price_paise: "1,499.50", discount_price_paise: "999" });
      expect(c.price_paise).toBe(149950);
      expect(c.discount_price_paise).toBe(99900);
      expect(c.learning_outcomes).toEqual(["A", "B"]);
    });
    it("rejects a discount that is not lower than the price", () => {
      const r = courseSchema.safeParse({ title: "Abc", slug: "abc", level: "beginner", language: "English", duration_minutes: 0, price_paise: "500", discount_price_paise: "500", status: "draft" });
      expect(r.success).toBe(false);
    });
    it("requires a file for file resources, a URL for links, and a course for purchaser-only", () => {
      const base = { title: "Notes", kind: "pdf", visibility: "public", is_published: "on" };
      expect(resourceSchema.safeParse(base).success).toBe(false);
      expect(resourceSchema.safeParse({ ...base, storage_path: "x/a.pdf" }).success).toBe(true);
      expect(resourceSchema.safeParse({ ...base, kind: "link", external_url: "javascript:alert(1)" }).success).toBe(false);
      expect(resourceSchema.safeParse({ ...base, storage_path: "x/a.pdf", visibility: "purchasers" }).success).toBe(false);
    });
    it("validates coupons", () => {
      const base = { code: " save10 ", discount_type: "percent", discount_value: "10", per_user_limit: "1", is_active: "on" };
      const ok = couponSchema.safeParse(base);
      expect(ok.success && ok.data.code).toBe("SAVE10");
      expect(couponSchema.safeParse({ ...base, discount_value: "150" }).success).toBe(false);
      expect(couponSchema.safeParse({ ...base, starts_at: "2026-02-02T10:00", expires_at: "2026-02-01T10:00" }).success).toBe(false);
      expect(couponSchema.safeParse({ ...base, code: "a b" }).success).toBe(false);
    });
  });

  describe("courses and curriculum", () => {
    it("blocks publishing until there is a published lesson, then goes live and stays hidden when archived", async () => {
      const created = await courses.createCourse(db, courseInput());
      if (!created.ok) throw new Error(created.error);
      const { id, slug: s } = created.data;

      const early = await courses.setCourseStatus(db, id, "published");
      expect(early.ok).toBe(false);

      const m = await courses.addModule(db, id, moduleSchema.parse({ title: "Module 1" }));
      expect(m.ok).toBe(true);
      const { data: mod } = await db.from("modules").select("id").eq("course_id", id).single();
      const lesson = lessonSchema.parse({ title: "Lesson 1", duration_minutes: "12", is_published: "on", is_free_preview: "on" });
      expect((await courses.addLesson(db, mod!.id, lesson)).ok).toBe(true);

      const { data: dur } = await db.from("courses").select("duration_minutes").eq("id", id).single();
      expect(dur!.duration_minutes).toBe(12); // derived from lessons

      expect((await anon.from("courses").select("id").eq("id", id)).data).toHaveLength(0); // draft hidden
      expect((await courses.setCourseStatus(db, id, "published")).ok).toBe(true);
      expect((await anon.from("courses").select("id").eq("id", id)).data).toHaveLength(1);
      expect((await courses.setCourseStatus(db, id, "archived")).ok).toBe(true);
      expect((await anon.from("courses").select("id").eq("id", id)).data).toHaveLength(0);
      void s;
    });

    it("reports a duplicate slug clearly", async () => {
      const input = courseInput();
      expect((await courses.createCourse(db, input)).ok).toBe(true);
      const dup = await courses.createCourse(db, courseInput({ slug: input.slug }));
      expect(dup.ok === false && dup.error).toMatch(/slug/i);
    });

    it("reorders modules and lessons", async () => {
      const c = await courses.createCourse(db, courseInput());
      if (!c.ok) throw new Error(c.error);
      for (const t of ["A", "B", "C"]) await courses.addModule(db, c.data.id, { title: t });
      const order = async () => (await db.from("modules").select("title").eq("course_id", c.data.id).order("position")).data!.map((m) => m.title).join("");
      expect(await order()).toBe("ABC");
      const { data: mods } = await db.from("modules").select("id,title").eq("course_id", c.data.id);
      const idOf = (t: string) => mods!.find((m) => m.title === t)!.id;
      await courses.moveModule(db, idOf("C"), -1);
      expect(await order()).toBe("ACB");
      await courses.moveModule(db, idOf("A"), -1); // already first
      expect(await order()).toBe("ACB");
    });

    it("refuses to delete a course with enrolled students but deletes an empty draft", async () => {
      const a = await courses.createCourse(db, courseInput()); if (!a.ok) throw new Error(a.error);
      await db.from("enrollments").insert({ user_id: ALICE, course_id: a.data.id });
      const blocked = await courses.deleteCourse(db, a.data.id);
      expect(blocked.ok === false && blocked.error).toMatch(/archive/i);
      const b = await courses.createCourse(db, courseInput()); if (!b.ok) throw new Error(b.error);
      expect((await courses.deleteCourse(db, b.data.id)).ok).toBe(true);
    });
  });

  describe("coupons", () => {
    it("stores fixed discounts in paise, rejects duplicate codes, protects used coupons", async () => {
      const code = `T${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      const input = couponSchema.parse({ code, discount_type: "fixed", discount_value: "100", per_user_limit: "1", is_active: "on" });
      const created = await coupons.createCoupon(db, input);
      if (!created.ok) throw new Error(created.error);
      const { data: row } = await db.from("coupons").select("discount_value,max_discount_paise").eq("id", created.data.id).single();
      expect(row!.discount_value).toBe(10000);
      const dup = await coupons.createCoupon(db, input);
      expect(dup.ok === false && dup.error).toMatch(/already exists/i);

      await db.from("coupons").update({ times_redeemed: 3 }).eq("id", created.data.id);
      const del = await coupons.deleteCoupon(db, created.data.id);
      expect(del.ok === false && del.error).toMatch(/deactivate/i);
      expect((await coupons.setCouponActive(db, created.data.id, false)).ok).toBe(true);
    });
  });

  describe("resources", () => {
    it("creates, restricts to the right course's lessons, grants by email, and deletes", async () => {
      const c1 = await courses.createCourse(db, courseInput()); if (!c1.ok) throw new Error(c1.error);
      const c2 = await courses.createCourse(db, courseInput()); if (!c2.ok) throw new Error(c2.error);
      await courses.addModule(db, c1.data.id, { title: "Module" });
      const { data: mod } = await db.from("modules").select("id").eq("course_id", c1.data.id).single();
      await courses.addLesson(db, mod!.id, lessonSchema.parse({ title: "Lesson", duration_minutes: "1", is_published: "on" }));
      const { data: lesson } = await db.from("lessons").select("id").eq("module_id", mod!.id).single();

      const base = { title: "Slides", kind: "ppt", storage_path: "abc/slides.pptx", visibility: "purchasers", is_published: "on" };
      const wrongCourse = await resources.createResource(db, resourceSchema.parse({ ...base, course_id: c2.data.id, lesson_id: lesson!.id }));
      expect(wrongCourse.ok === false && wrongCourse.error).toMatch(/doesn't belong/i);

      const made = await resources.createResource(db, resourceSchema.parse({ ...base, course_id: c1.data.id, lesson_id: lesson!.id }));
      if (!made.ok) throw new Error(made.error);

      const swapped = await resources.updateResource(db, made.data.id, resourceSchema.parse({ ...base, storage_path: "new/slides.pptx", course_id: c1.data.id }));
      expect(swapped.ok && swapped.data.replacedPath).toBe("abc/slides.pptx");

      expect((await resources.grantByEmail(db, made.data.id, "nobody@test.dev")).ok).toBe(false);
      expect((await resources.grantByEmail(db, made.data.id, "ALICE@test.dev")).ok).toBe(true);
      expect((await resources.grantByEmail(db, made.data.id, "alice@test.dev")).ok).toBe(true); // idempotent
      const { count } = await db.from("resource_access_grants").select("*", { count: "exact", head: true }).eq("resource_id", made.data.id);
      expect(count).toBe(1);

      const gone = await resources.deleteResource(db, made.data.id);
      expect(gone.ok && gone.data.storagePath).toBe("new/slides.pptx");
    });
  });

  describe("site content", () => {
    it("generates slugs, drops unknown fields, enforces uniqueness and stamps announcement publish time", async () => {
      const name = `Cat ${Math.random().toString(36).slice(2, 7)}`;
      const r = await content.saveRow(db, "categories", null, { name, slug: "", description: "d", sort_order: "3", evil_column: "x" });
      expect(r.ok).toBe(true);
      const { data } = await db.from("categories").select("slug,sort_order").eq("name", name).single();
      expect(data!.slug).toMatch(/^cat-/);
      expect(data!.sort_order).toBe(3);
      const dup = await content.saveRow(db, "categories", null, { name, slug: data!.slug });
      expect(dup.ok).toBe(false);
      expect(content.parseSectionInput("nope", {}).ok).toBe(false);

      const a = await content.saveRow(db, "announcements", null, { title: "Hello", body: "World", is_published: "on" });
      if (!a.ok) throw new Error(a.error);
      const { data: ann } = await db.from("announcements").select("published_at,is_published").eq("id", a.data.id).single();
      expect(ann!.is_published && ann!.published_at).toBeTruthy();
      const before = ann!.published_at;
      await content.saveRow(db, "announcements", a.data.id, { title: "Hello 2", body: "World", is_published: "on" });
      const { data: after } = await db.from("announcements").select("published_at").eq("id", a.data.id).single();
      expect(after!.published_at).toBe(before); // not re-stamped
      expect((await content.deleteRow(db, "announcements", a.data.id)).ok).toBe(true);
    });
  });

  describe("student status guards", () => {
    it("refuses to suspend yourself or another admin", async () => {
      const self = await setStudentStatus(db, ADMIN, ADMIN, "suspended");
      expect(self.ok === false && self.error).toMatch(/own account/i);
      await db.from("user_roles").insert({ user_id: ALICE, role_id: (await db.from("roles").select("id").eq("name", "admin").single()).data!.id });
      const other = await setStudentStatus(db, ADMIN, ALICE, "suspended");
      expect(other.ok === false && other.error).toMatch(/administrator/i);
      await db.from("user_roles").delete().eq("user_id", ALICE).eq("role_id", (await db.from("roles").select("id").eq("name", "admin").single()).data!.id);
    });
  });
});
