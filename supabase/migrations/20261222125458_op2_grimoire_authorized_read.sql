-- Read projections from the existing private catalogue, never learning/casting.
-- Only empty permission infrastructure is installed. Existing catalogue/sheets unchanged.
do $$begin if current_user<>'postgres' then raise exception 'INSTALL_AS_POSTGRES';end if;end$$;
create table cris_private.op2_grimoire_read_grants (
 campaign_id uuid not null references public.campaigns(id) on delete cascade,
 catalog_key text not null, ritual_id text not null,
 audience text not null check(audience='campaign' or audience like 'user:%'),
 target_user uuid references auth.users(id) on delete cascade,
 catalog_version text not null,
 variants text[] not null check(cardinality(variants)>0 and variants<@array['BASICO','DISCENTE','VERDADEIRO']::text[]),
 approved_by uuid not null,approved_at timestamptz not null default now(),
 primary key(campaign_id,catalog_key,ritual_id,audience),
 foreign key(catalog_key,ritual_id) references cris_private.op2_rituals(catalog_key,ritual_id),
 foreign key(catalog_key,catalog_version) references cris_private.op2_catalog_releases(catalog_key,catalog_version),
 check((audience='campaign' and target_user is null) or (target_user is not null and audience='user:'||target_user::text))
);
alter table cris_private.op2_grimoire_read_grants enable row level security;
alter table cris_private.op2_grimoire_read_grants force row level security;
revoke all on cris_private.op2_grimoire_read_grants from public,anon,authenticated,service_role;

create function cris_private.op2_grimoire_read(c uuid,q text,element text,circle int,max_level int,learning text,skip int,take int)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare gm boolean; ver text; own jsonb; lev int; result jsonb; readers jsonb:='[]';
begin
 if auth.uid() is null or not cris_private.can_access_campaign(c,false) then raise exception 'CAMPAIGN_ACCESS_DENIED';end if;
 gm:=cris_private.can_access_campaign(c,true);
 select current_version into ver from cris_private.op2_ritual_catalogs where catalog_key='reescritos-op2';
 if ver is distinct from '0.4.0-preliminar' then raise exception 'UNSUPPORTED_GRIMOIRE_VERSION';end if;
 if length(coalesce(q,''))>200 or (element is not null and element not in ('Sangue','Morte','Energia','Conhecimento','Medo')) or (circle is not null and circle not between 1 and 4) or (max_level is not null and max_level not between 1 and 10) or learning is null or learning not in ('all','registered','unlearned','learned') or skip is null or skip<0 or take is null or take not between 1 and 50 then raise exception 'INVALID_GRIMOIRE_FILTER';end if;
 select payload into own from public.character_sheets where user_id=auth.uid() and campaign_id=c;
 if (own->>'level')~'^[0-9]+$' then lev:=(own->>'level')::int;end if;
 if gm then select coalesce(jsonb_agg(jsonb_build_object('id',u.user_id,'name',coalesce(nullif(s.payload->>'name',''),'Participante '||left(u.user_id::text,8))) order by u.user_id),'[]') into readers from (select user_id from public.campaign_members where campaign_id=c union select owner_id from public.campaigns where id=c) u left join public.character_sheets s on s.user_id=u.user_id and s.campaign_id=c;end if;
 with visible as (
 select r.*, coalesce((select array_agg(distinct code) from cris_private.op2_grimoire_read_grants g cross join unnest(g.variants) code where g.campaign_id=c and g.catalog_key=r.catalog_key and g.ritual_id=r.ritual_id and g.catalog_version=ver and (g.audience='campaign' or g.target_user=auth.uid())),'{}'::text[]) allowed,
 exists(select 1 from cris_private.op2_grimoire_read_grants g where g.campaign_id=c and g.catalog_key=r.catalog_key and g.ritual_id=r.ritual_id and g.catalog_version=ver and g.audience='campaign') campaign_read,
 (select count(*) from cris_private.op2_grimoire_read_grants g where g.campaign_id=c and g.catalog_key=r.catalog_key and g.ritual_id=r.ritual_id and g.catalog_version=ver and g.target_user is not null) reader_count,
 coalesce((own#>'{sheetExperience,paranormal,rituals}') ? r.ritual_id,false) or (r.ritual_id='OP2-046' and coalesce((own#>'{sheetExperience,paranormal,rituals}') ? 'descarnar',false)) registered
 from cris_private.op2_rituals r where r.catalog_key='reescritos-op2'
 ), filtered as (
 select * from visible r where (gm or cardinality(allowed)>0)
 and (coalesce(q,'')='' or strpos(lower(r.name||' '||coalesce(r.description,'')||' '||r.effect_full),lower(q))>0)
 and (element is null or element=any(r.elements)) and (circle is null or circle=r.adapted_circle) and (max_level is null or r.min_level<=max_level)
 and (learning='all' or learning='unlearned' or learning='registered' and registered)
 ), page as (select * from filtered order by name,ritual_id offset skip limit take)
 select jsonb_build_object('protocol',1,'gm',gm,'catalogVersion',ver,'learningEnabled',false,'total',(select count(*) from filtered),'readers',readers,'items',coalesce(jsonb_agg(jsonb_build_object(
 'id',r.ritual_id,'name',r.name,'elements',r.elements,'circle',r.adapted_circle,'minLevel',r.min_level,'description',r.description,'pa',r.pa_original,'pd',r.pd_initial,'target',r.target_and_range,'duration',r.duration,'resistance',r.resistance,'requirements',r.requirements,'fullEffect',r.effect_full,'halfEffect',r.effect_half,'exclusive',r.exclusive_character_key is not null,'validationStatus',r.validation_status,
 'status',case when r.registered then 'registered' when gm and not r.campaign_read and r.reader_count=0 then 'unapproved' when lev is not null and lev<r.min_level then 'blocked' else 'available' end,
 'campaignRead',case when gm then r.campaign_read else null end,'readerCount',case when gm then r.reader_count else null end,
 'variants',(select coalesce(jsonb_agg(jsonb_build_object('code',v.code,'sourceEnabled',v.source_enabled,'minLevel',v.min_level,'pa',v.pa_original,'pd',v.pd_initial,'fullEffect',v.effect_full,'halfEffect',v.effect_half,'status',v.validation_status) order by v.code),'[]') from cris_private.op2_ritual_versions v where v.catalog_key=r.catalog_key and v.ritual_id=r.ritual_id and (gm or v.source_enabled and v.code=any(r.allowed)))
 ) order by r.name,r.ritual_id),'[]')) into result from page r;
 return result;
end$$;
create function public.op2_grimoire_read(p_campaign_id uuid,p_search text default '',p_element text default null,p_circle int default null,p_max_level int default null,p_learning text default 'all',p_offset int default 0,p_limit int default 12)
returns jsonb language sql security invoker set search_path='' as $$select cris_private.op2_grimoire_read(p_campaign_id,p_search,p_element,p_circle,p_max_level,p_learning,p_offset,p_limit)$$;
revoke all on function cris_private.op2_grimoire_read(uuid,text,text,int,int,text,int,int),public.op2_grimoire_read(uuid,text,text,int,int,text,int,int) from public,anon;
grant execute on function cris_private.op2_grimoire_read(uuid,text,text,int,int,text,int,int),public.op2_grimoire_read(uuid,text,text,int,int,text,int,int) to authenticated;

create function cris_private.op2_grimoire_authorize(c uuid,ritual text,audience text,allow_read boolean,expected_version text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r cris_private.op2_rituals%rowtype; ver text; target uuid;
begin
 if auth.uid() is null or not cris_private.can_access_campaign(c,true) then raise exception 'GM_APPROVAL_REQUIRED';end if;
 select current_version into ver from cris_private.op2_ritual_catalogs where catalog_key='reescritos-op2';
 if ver is distinct from '0.4.0-preliminar' or ver is distinct from expected_version then raise exception 'GRIMOIRE_VERSION_CONFLICT';end if;
 if allow_read is null or audience is null then raise exception 'INVALID_READ_PERMISSION';end if;
 select * into r from cris_private.op2_rituals where catalog_key='reescritos-op2' and ritual_id=ritual;
 if not found then raise exception 'RITUAL_NOT_FOUND';end if;
 if audience<>'campaign' then
  begin target:=audience::uuid;exception when invalid_text_representation then raise exception 'INVALID_READ_PERMISSION';end;
  if allow_read and not exists(select 1 from public.campaign_members where campaign_id=c and user_id=target) and not exists(select 1 from public.campaigns where id=c and owner_id=target) then raise exception 'READER_NOT_IN_CAMPAIGN';end if;
 elsif r.exclusive_character_key is not null and allow_read then raise exception 'EXCLUSIVE_REQUIRES_NAMED_READER';end if;
 if allow_read then
  if not exists(select 1 from cris_private.op2_ritual_versions where catalog_key=r.catalog_key and ritual_id=r.ritual_id and code='BASICO' and source_enabled) then raise exception 'BASIC_NOT_APPROVED_FOR_READ';end if;
  insert into cris_private.op2_grimoire_read_grants(campaign_id,catalog_key,ritual_id,audience,target_user,catalog_version,variants,approved_by)
   values(c,r.catalog_key,r.ritual_id,case when target is null then 'campaign' else 'user:'||target::text end,target,ver,array['BASICO'],auth.uid())
   on conflict on constraint op2_grimoire_read_grants_pkey do update set catalog_version=excluded.catalog_version,variants=excluded.variants,approved_by=excluded.approved_by,approved_at=clock_timestamp();
 else delete from cris_private.op2_grimoire_read_grants g where g.campaign_id=c and g.catalog_key=r.catalog_key and g.ritual_id=r.ritual_id and g.audience=case when target is null then 'campaign' else 'user:'||target::text end;end if;
 return jsonb_build_object('readOnly',true,'learningGranted',false);
end$$;
create function public.op2_grimoire_authorize(p_campaign_id uuid,p_ritual_id text,p_audience text,p_allow boolean,p_catalog_version text)
returns jsonb language sql security invoker set search_path='' as $$select cris_private.op2_grimoire_authorize(p_campaign_id,p_ritual_id,p_audience,p_allow,p_catalog_version)$$;
revoke all on function cris_private.op2_grimoire_authorize(uuid,text,text,boolean,text),public.op2_grimoire_authorize(uuid,text,text,boolean,text) from public,anon;
grant execute on function cris_private.op2_grimoire_authorize(uuid,text,text,boolean,text),public.op2_grimoire_authorize(uuid,text,text,boolean,text) to authenticated;
