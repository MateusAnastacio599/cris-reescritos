-- Read-only administrative verification; run over a privileged SQL connection.
with source as (
 select source_document,source_sha256 from cris_private.op2_catalog_releases
 where catalog_key='reescritos-op2' and catalog_version=(
 select current_version from cris_private.op2_ritual_catalogs where catalog_key='reescritos-op2')
), original as (select value r from source,jsonb_array_elements(source_document->'rituals')),
variant_source as (select r->>'id' id,v from original,jsonb_array_elements(r->'versions') v)
select
 (select count(*) from cris_private.op2_rituals) rituals,
 (select count(distinct ritual_id) from cris_private.op2_rituals) distinct_ids,
 (select count(distinct slug) from cris_private.op2_rituals) distinct_slugs,
 (select count(*) from cris_private.op2_ritual_versions) versions,
 (select count(*) from cris_private.op2_rituals where player_visible or enabled or learned_by_default) exposed_rituals,
 (select count(*) from cris_private.op2_ritual_versions where enabled) enabled_versions,
 (select count(*) from cris_private.op2_ritual_versions where code<>'BASICO' and not source_enabled and effect_full is null and effect_half is null and pa_original is null and pd_initial is null) disabled_unreviewed_versions,
 (select count(*) from original o join cris_private.op2_rituals t on t.ritual_id=o.r->>'id'
 where t.source_record=o.r and t.effect_full=o.r->>'effect_full' and t.effect_half=o.r->>'effect_half'
 and t.elements=array(select jsonb_array_elements_text(o.r->'elements'))
 and t.tags=array(select jsonb_array_elements_text(o.r->'tags'))
 and t.category_primary=o.r->>'category_primary'
 and t.adapted_circle=(o.r#>>'{access_op2,circle_op2}')::int
 and t.min_level=(o.r#>>'{access_op2,min_level_base}')::int
 and t.pa_original=(o.r->>'pa_original_proposed')::int
 and t.pd_initial=(o.r->>'pd_proposed')::int
 and t.pd_override is not distinct from (o.r->>'pd_override')::int) exact_source_records,
 (select count(*) from variant_source s join cris_private.op2_ritual_versions t on t.ritual_id=s.id and t.code=s.v->>'code' where t.source_record=s.v) exact_source_versions,
 (select count(*) from cris_private.op2_rituals where pd_override is not null) cost_overrides,
 (select bool_and(half_once and half_skip_on_completion) from cris_private.op2_rituals) half_policies_preserved,
 (select bool_and(relrowsecurity and relforcerowsecurity) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='cris_private' and c.relname in ('op2_ritual_catalogs','op2_catalog_releases','op2_rituals','op2_ritual_versions')) forced_rls,
 (select source_sha256 from source) source_sha256;

select role_name,table_name,
 has_table_privilege(role_name,'cris_private.'||table_name,'SELECT') can_read,
 has_table_privilege(role_name,'cris_private.'||table_name,'INSERT') can_insert,
 has_table_privilege(role_name,'cris_private.'||table_name,'UPDATE') can_update,
 has_table_privilege(role_name,'cris_private.'||table_name,'DELETE') can_delete,
 has_function_privilege(role_name,'cris_private.import_op2_ritual_catalog(jsonb,text,integer)','EXECUTE') can_import
from unnest(array['anon','authenticated','service_role']) role_name
cross join unnest(array['op2_ritual_catalogs','op2_catalog_releases','op2_rituals','op2_ritual_versions']) table_name;
