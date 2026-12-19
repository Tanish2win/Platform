import {PGlite} from '@electric-sql/pglite';
import {citext} from '@electric-sql/pglite/contrib/citext';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {pg_trgm} from '@electric-sql/pglite/contrib/pg_trgm';
import {readFileSync,readdirSync} from 'node:fs';
const root=process.argv[2] || process.cwd()+'/supabase';
const pg=new PGlite({extensions:{citext,pgcrypto,pg_trgm}});
await pg.exec(`create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create schema storage;
create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
create table storage.buckets(id text primary key,name text,public boolean);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$select string_to_array(name,'/')$$;
grant usage on schema public,auth,storage to anon,authenticated,service_role;
alter default privileges in schema public grant all on tables to anon,authenticated,service_role;
alter default privileges in schema public grant all on sequences to anon,authenticated,service_role;`);
for(const name of readdirSync(root+'/migrations').sort()){
 try{await pg.exec(readFileSync(root+'/migrations/'+name,'utf8'));console.log('PASS migration',name)}
 catch(e){console.error('FAIL migration',name,e.message);process.exit(1)}
}
for(const name of readdirSync(root+'/tests').sort()){
 try{await pg.exec(readFileSync(root+'/tests/'+name,'utf8').replace(/^\\set.*$/gm,''));console.log('PASS SQL suite',name)}
 catch(e){console.error('FAIL SQL suite',name,e.message);try{await pg.exec('rollback')}catch{};process.exitCode=1;}
}
await pg.close();
