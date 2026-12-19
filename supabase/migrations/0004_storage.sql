-- Studybelike: storage buckets and policies.
-- 'resources' is PRIVATE: no client policy grants read; downloads use short-lived signed URLs
-- created server-side after can_access_resource() passes.
insert into storage.buckets (id, name, public) values
  ('resources',    'resources',    false),
  ('course-media', 'course-media', true),    -- thumbnails, banners (non-sensitive)
  ('avatars',      'avatars',      true)
on conflict (id) do nothing;

create policy resources_admin_all on storage.objects for all to authenticated
  using (bucket_id = 'resources' and (select public.is_admin()))
  with check (bucket_id = 'resources' and (select public.is_admin()));

create policy course_media_admin_write on storage.objects for all to authenticated
  using (bucket_id = 'course-media' and (select public.is_admin()))
  with check (bucket_id = 'course-media' and (select public.is_admin()));

create policy avatars_own_write on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
