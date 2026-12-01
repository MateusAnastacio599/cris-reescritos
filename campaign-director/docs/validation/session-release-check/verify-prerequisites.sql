-- SESSION-RELEASE-CHECK. Catalog/configuration only: no campaign rows or object bytes.
-- Run manually in the selected project. This does NOT install either migration.
begin read only;
select n.nspname as schema_name,c.relname,c.relrowsecurity
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname in
 ('director_workspaces','cris_push_preferences','cris_push_subscriptions','cris_push_config');
select column_name,data_type from information_schema.columns
where table_schema='public' and table_name='director_workspaces'
and column_name in ('owner_id','campaign_id','revision','media');
select id,public,file_size_limit,allowed_mime_types from storage.buckets
where id in ('cris-images','cris-audio');
select schemaname,tablename,policyname,permissive,roles,cmd,qual,with_check
from pg_policies where
 (schemaname='storage' and tablename='objects') or
 (schemaname='public' and tablename in ('director_workspaces','cris_push_preferences','cris_push_subscriptions','cris_push_config'))
order by schemaname,tablename,policyname;
select table_name,grantee,privilege_type from information_schema.role_table_grants
where table_schema='public' and table_name in
 ('director_workspaces','cris_push_preferences','cris_push_subscriptions','cris_push_config')
and grantee in ('anon','authenticated','service_role');
select column_name,has_column_privilege('authenticated','public.director_workspaces',column_name,'UPDATE') as authenticated_update
from information_schema.columns where table_schema='public' and table_name='director_workspaces'
and column_name in ('payload','media','revision','updated_at','owner_id');
select p.prosecdef as security_definer,
 has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated_execute,
 has_function_privilege('anon',p.oid,'EXECUTE') as anon_execute
from pg_proc p where p.oid=to_regprocedure('public.save_director_workspace(uuid,bigint,jsonb,jsonb)');
rollback;
-- Required after manual isolated migration:
-- two RESTRICTIVE storage guards, both TO authenticated;
-- cris_push_preferences RLS + own SELECT, no browser DML;
-- subscription/config tables inaccessible to anon/authenticated;
-- workspace RPC SECURITY INVOKER; column UPDATE excludes owner_id.
