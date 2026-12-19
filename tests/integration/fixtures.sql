-- Users for integration tests (auth.users is not reachable over REST).
insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000a1','admin@test.dev','{"full_name":"Admin"}'),
 ('00000000-0000-0000-0000-0000000000b1','alice@test.dev','{"full_name":"Alice"}')
on conflict do nothing;
insert into public.user_roles (user_id, role_id) select '00000000-0000-0000-0000-0000000000a1', id from public.roles where name='admin' on conflict do nothing;
