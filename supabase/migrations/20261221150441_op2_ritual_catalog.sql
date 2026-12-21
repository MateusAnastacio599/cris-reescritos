-- OP2-GRIMORIO-01. Private, unreleased catalogue; no sheet/campaign mutations.
-- The source document/seed must NEVER be committed to the public repository.
create table cris_private.op2_ritual_catalogs (
  catalog_key text primary key,
  campaign_label text not null,
  game_system text not null,
  current_version text not null,
  official boolean not null default false check (not official),
  player_visible boolean not null default false check (not player_visible),
  enabled boolean not null default false check (not enabled),
  metadata jsonb not null check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table cris_private.op2_catalog_releases (
  catalog_key text not null references cris_private.op2_ritual_catalogs(catalog_key),
  catalog_version text not null,
  source_sha256 text not null check (source_sha256 ~ '^[a-f0-9]{64}$'),
  source_document jsonb not null check (jsonb_typeof(source_document) = 'object'),
  import_report jsonb not null,
  imported_at timestamptz not null default now(),
  primary key (catalog_key, catalog_version)
);
alter table cris_private.op2_ritual_catalogs add constraint op2_catalog_current_release_fk
  foreign key (catalog_key, current_version)
  references cris_private.op2_catalog_releases(catalog_key, catalog_version)
  deferrable initially deferred;
create table cris_private.op2_rituals (
  catalog_key text not null references cris_private.op2_ritual_catalogs(catalog_key),
  ritual_id text not null,
  slug text not null,
  name text not null,
  element_label text not null,
  elements text[] not null,
  origin text not null,
  source_key text not null,
  source_url text,
  original_circle smallint check (original_circle between 1 and 4),
  adapted_circle smallint not null check (adapted_circle between 1 and 4),
  min_level smallint not null,
  category_primary text not null,
  categories_secondary text[] not null default '{}',
  use_context text not null,
  tags text[] not null,
  casting_mode text not null,
  pa_original integer not null check (pa_original > 0),
  pd_initial integer not null check (pd_initial >= 0),
  pd_override integer check (pd_override >= 0 and pd_override = pd_initial),
  pd_calculation_rule text not null,
  description text,
  effect_full text not null check (length(btrim(effect_full)) > 0),
  effect_half text not null check (length(btrim(effect_half)) > 0),
  half_trigger text not null,
  half_policy text not null,
  half_once boolean not null default true check (half_once),
  half_skip_on_completion boolean not null default true check (half_skip_on_completion),
  target_and_range text,
  duration text,
  resistance text,
  requirements text,
  exclusive_character_key text,
  validation_status text not null,
  release_status text not null,
  recommended_access text not null,
  requires_gm boolean generated always as
    (release_status = 'PLAYTEST_COM_MESTRE' or exclusive_character_key is not null) stored,
  balance_alert text,
  source_version text not null,
  row_revision integer not null default 1 check (row_revision > 0),
  changed_in_version text not null,
  player_visible boolean not null default false check (not player_visible),
  enabled boolean not null default false check (not enabled),
  learned_by_default boolean not null default false check (not learned_by_default),
  source_record jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (catalog_key, ritual_id),
  unique (catalog_key, slug),
  check (min_level = case adapted_circle when 1 then 1 when 2 then 4 when 3 then 7 when 4 then 9 end),
  foreign key (catalog_key, changed_in_version)
    references cris_private.op2_catalog_releases(catalog_key, catalog_version)
    deferrable initially deferred
);
create table cris_private.op2_ritual_versions (
  catalog_key text not null,
  ritual_id text not null,
  code text not null check (code in ('BASICO','DISCENTE','VERDADEIRO')),
  effective_circle smallint check (effective_circle between 1 and 4),
  min_level smallint,
  pa_original integer check (pa_original > 0),
  pd_initial integer check (pd_initial >= 0),
  pa_original_draft integer,
  pd_initial_draft integer,
  pa_extra_default integer,
  pd_extra_default integer,
  effect_full text,
  effect_half text,
  source_enabled boolean not null,
  enabled boolean not null default false check (not enabled),
  validation_status text,
  requires_learning boolean not null default true check (requires_learning),
  source_record jsonb not null,
  primary key (catalog_key, ritual_id, code),
  foreign key (catalog_key, ritual_id) references cris_private.op2_rituals(catalog_key, ritual_id),
  check ((effective_circle is null and min_level is null) or
    (effective_circle is not null and min_level is not null and min_level = case effective_circle when 1 then 1 when 2 then 4 when 3 then 7 when 4 then 9 end)),
  check (code = 'BASICO' or (not source_enabled and effect_full is null and effect_half is null
    and pa_original is null and pd_initial is null))
);
create index op2_ritual_elements_gin on cris_private.op2_rituals using gin(elements);
create index op2_ritual_tags_gin on cris_private.op2_rituals using gin(tags);
create index op2_ritual_filters on cris_private.op2_rituals(catalog_key, adapted_circle, category_primary, casting_mode);

-- Reuse the existing private schema ACL; do not change access to unrelated objects.
alter table cris_private.op2_ritual_catalogs enable row level security;
alter table cris_private.op2_ritual_catalogs force row level security;
alter table cris_private.op2_catalog_releases enable row level security;
alter table cris_private.op2_catalog_releases force row level security;
alter table cris_private.op2_rituals enable row level security;
alter table cris_private.op2_rituals force row level security;
alter table cris_private.op2_ritual_versions enable row level security;
alter table cris_private.op2_ritual_versions force row level security;
revoke all on cris_private.op2_ritual_catalogs, cris_private.op2_catalog_releases,
  cris_private.op2_rituals, cris_private.op2_ritual_versions from public, anon, authenticated;
grant select, insert, update on cris_private.op2_ritual_catalogs,
  cris_private.op2_rituals, cris_private.op2_ritual_versions to service_role;
grant select, insert on cris_private.op2_catalog_releases to service_role;

create function cris_private.op2_keep_release_immutable() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  raise exception 'Catalogue releases are immutable; import a new version instead.';
end;
$$;
revoke all on function cris_private.op2_keep_release_immutable() from public, anon, authenticated;
create trigger op2_release_immutable before update or delete on cris_private.op2_catalog_releases
  for each row execute function cris_private.op2_keep_release_immutable();

create function cris_private.import_op2_ritual_catalog(
  p_document jsonb, p_source_sha256 text, p_expected_count integer default 110
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  k constant text := 'reescritos-op2';
  ver text := p_document->>'catalog_version';
  old_release jsonb;
  current_ver text;
  r jsonb;
  v jsonb;
  old_record jsonb;
  c integer;
  vc integer;
  expected_circle integer;
  expected_level integer;
  inserted_count integer := 0;
  updated_count integer := 0;
  unchanged_count integer := 0;
  report jsonb;
begin
  if p_expected_count < 1 or p_expected_count > 10000 or p_expected_count is null
    or p_source_sha256 is null or p_source_sha256 !~ '^[a-f0-9]{64}$'
    or jsonb_typeof(p_document) is distinct from 'object'
    or ver is null or ver !~ '^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.-]+)?$'
    or p_document->>'campaign' is distinct from 'Reescritos'
    or jsonb_typeof(p_document->'rituals') is distinct from 'array'
    or p_document#>'{import_safety,default_player_visible}' is distinct from 'false'::jsonb
    or p_document#>'{import_safety,default_enabled}' is distinct from 'false'::jsonb
    or p_document#>'{mechanics,homebrew_not_official}' is distinct from 'true'::jsonb
    or p_document#>'{mechanics,player_visible_by_default}' is distinct from 'false'::jsonb
    or p_document#>'{mechanics,circle_progression_homebrew}' is distinct from '{"1":1,"2":4,"3":7,"4":9}'::jsonb
  then raise exception 'Invalid or unsafe OP2 catalogue header.'; end if;
  c := jsonb_array_length(p_document->'rituals');
  if c <> p_expected_count or (p_document#>>'{counts,total}')::integer is distinct from c then
    raise exception 'Expected % rituals; received %.', p_expected_count,c;
  end if;
  if (select count(distinct e->>'id') from jsonb_array_elements(p_document->'rituals') e) <> c
    or (select count(distinct e->>'slug') from jsonb_array_elements(p_document->'rituals') e) <> c then
    raise exception 'Duplicate or missing ritual id/slug.';
  end if;
  -- A transaction-scoped import lock prevents racing revisions/releases.
  perform pg_advisory_xact_lock(hashtextextended(k,0));
  select source_document into old_release from cris_private.op2_catalog_releases
    where catalog_key=k and catalog_version=ver;
  if found then
    if old_release is distinct from p_document then
      raise exception 'Catalogue version % already exists with different contents; bump the version.',ver;
    end if;
    return jsonb_build_object('catalog_key',k,'version',ver,'already_imported',true,
      'inserted',0,'updated',0,'unchanged',c,'rituals',c,'versions',c*3);
  end if;
  select current_version into current_ver from cris_private.op2_ritual_catalogs where catalog_key=k;
  if current_ver is not null and
    (regexp_match(ver,'^([0-9]+)\.([0-9]+)\.([0-9]+)'))::integer[] <=
    (regexp_match(current_ver,'^([0-9]+)\.([0-9]+)\.([0-9]+)'))::integer[] then
    raise exception 'A new import must increase the numeric catalogue version.';
  end if;
  if exists(select 1 from cris_private.op2_rituals old where old.catalog_key=k and not exists
    (select 1 from jsonb_array_elements(p_document->'rituals') incoming where incoming->>'id'=old.ritual_id)) then
    raise exception 'Import omits existing ritual IDs. Deletion or ID replacement is not allowed.';
  end if;
  for r in select value from jsonb_array_elements(p_document->'rituals') loop
    if jsonb_typeof(r) is distinct from 'object' or r->>'id' !~ '^OP2-[0-9]{3,}$'
      or coalesce(r->>'name','')='' or coalesce(r->>'slug','') !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
      or r->'player_visible' is distinct from 'false'::jsonb
      or r->'learned_by_default' is distinct from 'false'::jsonb
      or coalesce(r->>'effect_full','')='' or coalesce(r->>'effect_half','')=''
      or jsonb_typeof(r->'elements') is distinct from 'array'
      or jsonb_array_length(r->'elements')=0 or jsonb_typeof(r->'tags') is distinct from 'array'
      or jsonb_typeof(r->'access_op2') is distinct from 'object'
      or jsonb_typeof(r->'versions') is distinct from 'array'
      or jsonb_array_length(r->'versions')<>3
      or (select count(distinct e->>'code') from jsonb_array_elements(r->'versions') e)<>3
      or (r#>>'{access_op2,circle_op2}')::integer not between 1 and 4
    then raise exception 'Unsafe or incomplete ritual %.',r->>'id'; end if;
    expected_circle := (r#>>'{access_op2,circle_op2}')::integer;
    expected_level := case expected_circle when 1 then 1 when 2 then 4 when 3 then 7 when 4 then 9 end;
    if (r#>>'{access_op2,min_level_base}')::integer is distinct from expected_level then
      raise exception 'Invalid base circle/level for %.',r->>'id';
    end if;
    for v in select value from jsonb_array_elements(r->'versions') loop
      if v->>'code' not in ('BASICO','DISCENTE','VERDADEIRO') then raise exception 'Invalid variant code.'; end if;
      vc := expected_circle + case v->>'code' when 'BASICO' then 0 when 'DISCENTE' then 1 else 2 end;
      if (v->>'effective_circle')::integer is distinct from (case when vc<=4 then vc else null end)
        or (v->>'min_level')::integer is distinct from (case vc when 1 then 1 when 2 then 4 when 3 then 7 when 4 then 9 else null end) then
        raise exception 'Invalid variant progression for % / %.',r->>'id',v->>'code';
      end if;
      if v->>'code' <> 'BASICO' and (v->'enabled' is distinct from 'false'::jsonb
        or v->'effect_full' is distinct from 'null'::jsonb or v->'effect_half' is distinct from 'null'::jsonb
        or v ? 'pa_original' or v ? 'pd_initial') then
        raise exception 'Unreviewed variants cannot be enabled or have executable effects/costs.';
      end if;
      if v->>'code' = 'BASICO' and (v->'requires_learning' is distinct from 'true'::jsonb
        or v->'effect_full' is distinct from r->'effect_full' or v->'effect_half' is distinct from r->'effect_half'
        or (v->>'pa_original')::integer is distinct from (r->>'pa_original_proposed')::integer
        or (v->>'pd_initial')::integer is distinct from (r->>'pd_proposed')::integer) then
        raise exception 'Base variant must match the source ritual and require learning.';
      end if;
    end loop;
  end loop;
  insert into cris_private.op2_ritual_catalogs(catalog_key,campaign_label,game_system,current_version,metadata)
    values(k,p_document->>'campaign',p_document->>'game_system',ver,p_document-'rituals')
    on conflict(catalog_key) do update set current_version=excluded.current_version,
      metadata=excluded.metadata,campaign_label=excluded.campaign_label,game_system=excluded.game_system,updated_at=now();
  for r in select value from jsonb_array_elements(p_document->'rituals') loop
    select source_record into old_record from cris_private.op2_rituals where catalog_key=k and ritual_id=r->>'id';
    if found and old_record is not distinct from r then unchanged_count:=unchanged_count+1; continue; end if;
    if old_record is null then inserted_count:=inserted_count+1; else updated_count:=updated_count+1; end if;
    insert into cris_private.op2_rituals as existing (
      catalog_key,ritual_id,slug,name,element_label,elements,origin,source_key,source_url,original_circle,
      adapted_circle,min_level,category_primary,categories_secondary,use_context,tags,casting_mode,
      pa_original,pd_initial,pd_override,pd_calculation_rule,description,effect_full,effect_half,
      half_trigger,half_policy,target_and_range,duration,resistance,requirements,exclusive_character_key,
      validation_status,release_status,recommended_access,balance_alert,source_version,changed_in_version,source_record
    ) values (
      k,r->>'id',r->>'slug',r->>'name',r->>'element',array(select jsonb_array_elements_text(r->'elements')),
      r->>'origin',r->>'source_key',r->>'source_url',(r->>'original_circle')::smallint,
      (r#>>'{access_op2,circle_op2}')::smallint,(r#>>'{access_op2,min_level_base}')::smallint,
      r->>'category_primary',array(select jsonb_array_elements_text(coalesce(r->'categories_secondary','[]'::jsonb))),
      r->>'use_context',array(select jsonb_array_elements_text(r->'tags')),r->>'casting_mode',
      (r->>'pa_original_proposed')::integer,(r->>'pd_proposed')::integer,(r->>'pd_override')::integer,
      r->>'pd_calculation_rule',r->>'description_op2_draft',r->>'effect_full',r->>'effect_half',
      r->>'effect_half_trigger',r->>'half_effect_policy',r->>'target_and_range',r->>'duration',r->>'resistance',
      r->>'requirements',r#>>'{access_op2,exclusive_character_id}',r->>'validation_status',r->>'release_status',
      r->>'recommended_access',r->>'balance_alert',r->>'version',ver,r
    ) on conflict(catalog_key,ritual_id) do update set
      slug=excluded.slug,name=excluded.name,element_label=excluded.element_label,elements=excluded.elements,
      origin=excluded.origin,source_key=excluded.source_key,source_url=excluded.source_url,original_circle=excluded.original_circle,
      adapted_circle=excluded.adapted_circle,min_level=excluded.min_level,category_primary=excluded.category_primary,
      categories_secondary=excluded.categories_secondary,use_context=excluded.use_context,tags=excluded.tags,
      casting_mode=excluded.casting_mode,pa_original=excluded.pa_original,pd_initial=excluded.pd_initial,
      pd_override=excluded.pd_override,pd_calculation_rule=excluded.pd_calculation_rule,description=excluded.description,
      effect_full=excluded.effect_full,effect_half=excluded.effect_half,half_trigger=excluded.half_trigger,
      half_policy=excluded.half_policy,target_and_range=excluded.target_and_range,duration=excluded.duration,
      resistance=excluded.resistance,requirements=excluded.requirements,exclusive_character_key=excluded.exclusive_character_key,
      validation_status=excluded.validation_status,release_status=excluded.release_status,recommended_access=excluded.recommended_access,
      balance_alert=excluded.balance_alert,source_version=excluded.source_version,changed_in_version=ver,
      source_record=excluded.source_record,row_revision=existing.row_revision+1,updated_at=now();
    for v in select value from jsonb_array_elements(r->'versions') loop
      insert into cris_private.op2_ritual_versions(catalog_key,ritual_id,code,effective_circle,min_level,
        pa_original,pd_initial,pa_original_draft,pd_initial_draft,pa_extra_default,pd_extra_default,
        effect_full,effect_half,source_enabled,validation_status,source_record)
      values(k,r->>'id',v->>'code',(v->>'effective_circle')::smallint,(v->>'min_level')::smallint,
        (v->>'pa_original')::integer,(v->>'pd_initial')::integer,(v->>'pa_original_draft')::integer,
        (v->>'pd_initial_draft')::integer,(v->>'pa_extra_default')::integer,(v->>'pd_extra_default')::integer,
        v->>'effect_full',v->>'effect_half',(v->>'enabled')::boolean,v->>'validation_status',v)
      on conflict(catalog_key,ritual_id,code) do update set effective_circle=excluded.effective_circle,
        min_level=excluded.min_level,pa_original=excluded.pa_original,pd_initial=excluded.pd_initial,
        pa_original_draft=excluded.pa_original_draft,pd_initial_draft=excluded.pd_initial_draft,
        pa_extra_default=excluded.pa_extra_default,pd_extra_default=excluded.pd_extra_default,
        effect_full=excluded.effect_full,effect_half=excluded.effect_half,source_enabled=excluded.source_enabled,
        validation_status=excluded.validation_status,source_record=excluded.source_record;
    end loop;
  end loop;
  report:=jsonb_build_object('catalog_key',k,'version',ver,'already_imported',false,'inserted',inserted_count,
    'updated',updated_count,'unchanged',unchanged_count,'rituals',c,'versions',c*3);
  insert into cris_private.op2_catalog_releases(catalog_key,catalog_version,source_sha256,source_document,import_report)
    values(k,ver,p_source_sha256,p_document,report);
  return report;
end;
$$;
revoke all on function cris_private.import_op2_ritual_catalog(jsonb,text,integer) from public,anon,authenticated;
grant execute on function cris_private.import_op2_ritual_catalog(jsonb,text,integer) to service_role;
comment on table cris_private.op2_rituals is 'Experimental house-rule catalogue. No player release, learning or execution granted.';
comment on column cris_private.op2_ritual_versions.source_enabled is 'Source definition flag only. Never player/campaign authorization.';
comment on column cris_private.op2_rituals.exclusive_character_key is 'Narrative source key; NOT a user UUID. Future explicit authorized mapping required.';
