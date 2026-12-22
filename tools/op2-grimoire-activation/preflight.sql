-- Read-only, safe for an authorized administrative connection. No sheet content.
begin transaction read only;
select version,name from supabase_migrations.schema_migrations order by version;
select to_regclass('cris_private.op2_grimoire_read_grants') read_grants,
 to_regprocedure('public.op2_grimoire_read(uuid,text,text,integer,integer,text,integer,integer)') read_rpc,
 to_regprocedure('public.op2_grimoire_authorize(uuid,text,text,boolean,text)') authorize_rpc,
 to_regprocedure('cris_private.can_access_campaign(uuid,boolean)') campaign_access,
 to_regprocedure('public.op2_vocation_capability(uuid)') b3,
 to_regprocedure('cris_private.op2_legacy_sheet_writable(jsonb)') b3h;
select current_version from cris_private.op2_ritual_catalogs where catalog_key='reescritos-op2';
select count(*) rituals,count(distinct ritual_id) ids,count(distinct slug) slugs,
 count(*) filter(where enabled or player_visible or learned_by_default) exposed
 from cris_private.op2_rituals where catalog_key='reescritos-op2';
select count(*) variants,count(*) filter(where enabled) enabled,
 count(*) filter(where code<>'BASICO' and not source_enabled) unreviewed
 from cris_private.op2_ritual_versions where catalog_key='reescritos-op2';
commit;
