-- B3-H: independent RLS barrier for direct legacy clients, including when the
-- trigger is accidentally disabled. No records or campaign settings are changed.
-- Install after 20261221211328, as postgres. Never disable RLS/trigger to roll back.
do $$begin
 if current_user <> 'postgres' then raise exception 'INSTALL_AS_POSTGRES';end if;
 if to_regprocedure('cris_private.op2_guard_specialized_sheet()') is null then raise exception 'INSTALL_B3_GUARD_FIRST';end if;
 if not exists(select 1 from pg_class where oid='public.character_sheets'::regclass and relrowsecurity) then raise exception 'CHARACTER_SHEET_RLS_REQUIRED';end if;
end$$;

create function cris_private.op2_legacy_sheet_writable(s jsonb) returns boolean
language sql immutable security invoker set search_path='' as $$
 select coalesce(jsonb_typeof(s)='object'
 and (s#>>'{sheetExperience,version}' is null or s#>>'{sheetExperience,version}' in ('0','1'))
 and (s#>'{sheetExperience,contracts,vocation}' is null or s#>'{sheetExperience,contracts,vocation}'='null'::jsonb)
 and s#>>'{sheetExperience,contracts,domains,vocation,id}' is distinct from 'reescritos-vocations'
 and (s->'abilities' is null or jsonb_typeof(s->'abilities')='array')
 and not exists(select 1 from jsonb_array_elements(case when jsonb_typeof(s->'abilities')='array' then s->'abilities' else '[]'::jsonb end) a
  where a->>'catalogId' like 'special:%'
   or a#>>'{acquisition,source,associationId}' is not null
   or a#>>'{activation,associationId}' is not null),false)
$$;
revoke all on function cris_private.op2_legacy_sheet_writable(jsonb) from public,anon;
grant execute on function cris_private.op2_legacy_sheet_writable(jsonb) to authenticated;

-- Restrictive policies intersect (AND) the existing campaign/owner policies.
-- Reads are unchanged. Approved postgres-owned RPCs continue to authorize and
-- construct the protected records; direct authenticated writes remain legacy only.
create policy op2_legacy_insert_only on public.character_sheets as restrictive
 for insert to authenticated with check(cris_private.op2_legacy_sheet_writable(payload));
create policy op2_legacy_update_only on public.character_sheets as restrictive
 for update to authenticated using(cris_private.op2_legacy_sheet_writable(payload))
 with check(cris_private.op2_legacy_sheet_writable(payload));
create policy op2_legacy_delete_only on public.character_sheets as restrictive
 for delete to authenticated using(cris_private.op2_legacy_sheet_writable(payload));
