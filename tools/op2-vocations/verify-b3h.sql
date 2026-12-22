-- READ ONLY. Run as the database owner after installing B3 + B3-H in homologation.
-- Does not approve campaigns or inspect character payloads. PASS here does not
-- replace two authenticated PostgREST sessions and real-browser homologation.
with required(name) as (values
 ('public.op2_vocation_capability(uuid)'),
 ('public.op2_vocation_enable(uuid,boolean)'),
 ('public.op2_vocation_transition(uuid,uuid,bigint,text,jsonb,boolean)'),
 ('public.op2_save_specialized_sheet(uuid,uuid,bigint,jsonb,integer)')
), required_policies(name) as (values ('op2_legacy_insert_only'),('op2_legacy_update_only'),('op2_legacy_delete_only'))
select 'public_rpc_exists_invoker_and_acl' check_name,
 coalesce(bool_and(p.oid is not null and not p.prosecdef and pg_get_userbyid(p.proowner)='postgres' and p.proconfig @> array['search_path=""']
  and has_function_privilege('authenticated',p.oid,'EXECUTE')
  and not has_function_privilege('anon',p.oid,'EXECUTE')),false) passed
from required r left join pg_proc p on p.oid=to_regprocedure(r.name)
union all
select 'character_sheet_rls_on',coalesce(bool_and(relrowsecurity and not relforcerowsecurity and pg_get_userbyid(relowner)='postgres'),false)
from pg_class where oid=to_regclass('public.character_sheets')
union all
select 'trigger_on',exists(select 1 from pg_trigger where tgrelid=to_regclass('public.character_sheets') and tgname='op2_specialized_sheet_guard' and tgenabled='O' and not tgisinternal)
union all
select 'restrictive_write_policies_present',coalesce(bool_and(p.oid is not null and not p.polpermissive
 and p.polroles=array[(select oid from pg_roles where rolname='authenticated')]
 and (p.polcmd='a' and p.polwithcheck is not null or p.polcmd='w' and p.polqual is not null and p.polwithcheck is not null or p.polcmd='d' and p.polqual is not null)),false)
from required_policies r left join pg_policy p on p.polname=r.name and p.polrelid=to_regclass('public.character_sheets')
union all
select 'private_predicate_invoker_and_acl',exists(select 1 from pg_proc where oid=to_regprocedure('cris_private.op2_legacy_sheet_writable(jsonb)') and not prosecdef and pg_get_userbyid(proowner)='postgres' and has_function_privilege('authenticated',oid,'EXECUTE') and not has_function_privilege('anon',oid,'EXECUTE'));

-- Private privileged entrypoints have the same signatures, and remain behind
-- server authorization even when called without the public invoker wrapper.
with required(name) as (values
 ('cris_private.op2_vocation_capability(uuid)'),
 ('cris_private.op2_vocation_enable(uuid,boolean)'),
 ('cris_private.op2_vocation_transition(uuid,uuid,bigint,text,jsonb,boolean)'),
 ('cris_private.op2_save_specialized_sheet(uuid,uuid,bigint,jsonb,integer)'))
select 'private_rpc_definer_owner_and_acl' check_name,
 coalesce(bool_and(p.oid is not null and p.prosecdef and pg_get_userbyid(p.proowner)='postgres'
 and has_function_privilege('authenticated',p.oid,'EXECUTE')
 and not has_function_privilege('anon',p.oid,'EXECUTE')
 and p.proconfig @> array['search_path=""']),false) passed
from required r left join pg_proc p on p.oid=to_regprocedure(r.name);
