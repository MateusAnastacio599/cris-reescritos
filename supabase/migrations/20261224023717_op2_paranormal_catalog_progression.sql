-- Private catalogue + explicit, revision-checked Transcender approval. Independent of B3.
-- Requires the ritual catalogue and authorized-read migration. Installs disabled; no seeds or character edits.
do $$begin
 if current_user<>'postgres' then raise exception 'INSTALL_AS_POSTGRES';end if;
 if to_regprocedure('public.op2_grimoire_read(uuid,text,text,integer,integer,text,integer,integer)') is null then raise exception 'INSTALL_GRIMOIRE_READ_FIRST';end if;
 if not exists(select 1 from pg_class where oid='public.character_sheets'::regclass and relrowsecurity) then raise exception 'SHEET_RLS_REQUIRED';end if;
end$$;
create table cris_private.op2_power_releases(version text primary key,source_sha256 text not null check(source_sha256~'^[a-f0-9]{64}$'),document jsonb not null,created_at timestamptz not null default now());
create table cris_private.op2_paranormal_authority(campaign_id uuid references public.campaigns(id),user_id uuid references auth.users(id),projection jsonb not null,primary key(campaign_id,user_id));
create table cris_private.op2_paranormal_requests(id uuid primary key default gen_random_uuid(),campaign_id uuid references public.campaigns(id),user_id uuid references auth.users(id),expected_revision bigint not null,version text not null references cris_private.op2_power_releases(version),power_id text not null,opportunity int not null,choices jsonb not null,preview jsonb not null,created_at timestamptz not null default now(),unique(campaign_id,user_id,opportunity));
alter table cris_private.op2_power_releases enable row level security;
alter table cris_private.op2_power_releases force row level security;
alter table cris_private.op2_paranormal_authority enable row level security;
alter table cris_private.op2_paranormal_authority force row level security;
alter table cris_private.op2_paranormal_requests enable row level security;
alter table cris_private.op2_paranormal_requests force row level security;
revoke all on cris_private.op2_power_releases,cris_private.op2_paranormal_authority,cris_private.op2_paranormal_requests from public,anon,authenticated,service_role;
create function cris_private.import_op2_power_catalog(d jsonb,h text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare p jsonb;
begin
 if d->>'catalogKey' is distinct from 'reescritos-op2-paranormal-powers' or d->>'version' is distinct from '0.4.0-playtest' or jsonb_array_length(d->'powers')<>27 or h!~'^[a-f0-9]{64}$' then raise exception 'INVALID_POWER_RELEASE';end if;
 if exists(select 1 from jsonb_array_elements(d->'powers') x group by x->>'id' having count(*)<>1) then raise exception 'DUPLICATE_POWER';end if;
 for p in select * from jsonb_array_elements(d->'powers') loop
  if coalesce(p->>'id','')!~'^[a-z][a-z0-9-]{1,80}$' or length(coalesce(p->>'baseEffect',''))<10 or coalesce((p->>'definitionVersion')::int,0)<1 or jsonb_typeof(p->'mechanics') is distinct from 'array' or jsonb_typeof(p->'choices') is distinct from 'array' or coalesce((p#>>'{requirements,minimumLevel}')::int,0) not between 1 and 10 or coalesce((p#>>'{requirements,minimumNex}')::int,0) not between 0 and 100 then raise exception 'INVALID_POWER_DEFINITION';end if;
 end loop;
 if exists(select 1 from cris_private.op2_power_releases where version=d->>'version' and (source_sha256<>h or document<>d)) then raise exception 'IMMUTABLE_RELEASE_CONFLICT';end if;
 insert into cris_private.op2_power_releases values(d->>'version',h,d,now()) on conflict do nothing;
 return jsonb_build_object('version',d->>'version','powers',27,'enabled',false);
end$$;
revoke all on function cris_private.import_op2_power_catalog(jsonb,text) from public,anon,authenticated,service_role;

-- Compare every write path, including existing SECURITY DEFINER vocation RPCs, with private authority.
-- No caller-settable GUC or role exception can forge an approved projection.
create function cris_private.op2_guard_paranormal_catalog() returns trigger language plpgsql security definer set search_path='' as $$
declare a jsonb; p jsonb;
begin
 if TG_OP='DELETE' then
  if exists(select 1 from cris_private.op2_paranormal_authority where campaign_id=OLD.campaign_id and user_id=OLD.user_id) then raise exception 'PARANORMAL_HISTORY_PROTECTED';end if;return OLD;
 end if;
 if TG_OP='UPDATE' and (NEW.campaign_id<>OLD.campaign_id or NEW.user_id<>OLD.user_id) and exists(select 1 from cris_private.op2_paranormal_authority where campaign_id=OLD.campaign_id and user_id=OLD.user_id) then raise exception 'PARANORMAL_CONTEXT_CHANGED';end if;
 select projection into a from cris_private.op2_paranormal_authority where campaign_id=NEW.campaign_id and user_id=NEW.user_id;
 if nullif(NEW.payload#>'{sheetExperience,paranormalCatalog}','null'::jsonb) is distinct from a then raise exception 'UNAUTHORIZED_PARANORMAL_PROJECTION';end if;
 if a is not null then
  if NEW.payload#>>'{sheetExperience,paranormal,schema}' is distinct from '1' or NEW.payload#>>'{sheetExperience,paranormal,rules,id}' is distinct from 'reescritos-op2-paranormal' or NEW.payload#>>'{sheetExperience,paranormal,rules,version}' is distinct from '1' then raise exception 'PARANORMAL_CONTRACT_REQUIRED';end if;
  if TG_OP='UPDATE' and (NEW.campaign_id<>OLD.campaign_id or NEW.user_id<>OLD.user_id) then raise exception 'PARANORMAL_CONTEXT_CHANGED';end if;
  if exists(select 1 from jsonb_array_elements(a->'acquisitions') x join jsonb_array_elements(coalesce(NEW.payload#>'{sheetExperience,paranormal,powers}','[]')) y on x->>'opportunityNex'=y->>'opportunityNex') then raise exception 'OPPORTUNITY_ALREADY_USED';end if;
  if exists(select 1 from jsonb_array_elements(a->'acquisitions') x join jsonb_array_elements(coalesce(NEW.payload#>'{sheetExperience,paranormal,powers}','[]')) y on x->>'powerId'=y->>'powerId') then raise exception 'POWER_ALREADY_ACQUIRED';end if;
  if (NEW.payload->>'level')::int < (select max((x->>'acquiredAtLevel')::int) from jsonb_array_elements(a->'acquisitions') x) then raise exception 'LEVEL_BELOW_ACQUISITION';end if;
  if jsonb_array_length(a->'acquisitions')+jsonb_array_length(coalesce(NEW.payload#>'{sheetExperience,paranormal,powers}','[]'))>4 then raise exception 'TOO_MANY_POWERS';end if;
  if TG_OP='UPDATE' and (NEW.revision<>OLD.revision+1 or NEW.payload#>>'{sheetExperience,paranormalWriteRevision}' is distinct from NEW.revision::text) then raise exception 'PARANORMAL_CLIENT_UPGRADE_REQUIRED';end if;
 end if;
 return NEW;
end$$;
revoke all on function cris_private.op2_guard_paranormal_catalog() from public,anon,authenticated,service_role;
create trigger op2_paranormal_catalog_guard before insert or update or delete on public.character_sheets for each row execute function cris_private.op2_guard_paranormal_catalog();

create function cris_private.op2_power_bonus(s jsonb) returns jsonb language plpgsql immutable security invoker set search_path='' as $$
declare a jsonb;m jsonb;aff boolean;pv int:=0;pd int:=0;delta int;
begin
 for a in select * from jsonb_array_elements(coalesce(s#>'{sheetExperience,paranormalCatalog,acquisitions}','[]')) loop
  aff:=coalesce(s#>>'{sheetExperience,paranormal,affinity,element}'=a#>>'{definition,element}',false);
  for m in select * from jsonb_array_elements(a#>'{definition,mechanics}') loop
   delta:=0;
   if m->>'kind'='resource_max_bonus' then delta:=case when aff then coalesce((m->>'affinityAmount')::int,(m->>'amount')::int) else (m->>'amount')::int end;end if;
   if m->>'kind'='resource_max_per_level' then delta:=(m->>'amountPerLevel')::int*(s->>'level')::int+case when aff then coalesce((m->>'affinityFlatBonus')::int,0) else 0 end;end if;
   if m->>'resource'='pvMax' then pv:=pv+delta;elsif m->>'resource'='pdMax' then pd:=pd+delta;end if;
  end loop;
 end loop;
 return jsonb_build_object('pvMax',pv,'pdMax',pd);
end$$;
revoke all on function cris_private.op2_power_bonus(jsonb) from public,anon,authenticated,service_role;

create function cris_private.op2_paranormal_plan(s jsonb,d jsonb,n int,ch jsonb,c uuid,u uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare a jsonb:=coalesce(s#>'{sheetExperience,paranormalCatalog}','{"schema":1,"acquisitions":[],"rituals":[]}');p jsonb:=s#>'{sheetExperience,paranormal}';cost int;v jsonb;r cris_private.op2_rituals%rowtype;rit jsonb;oldbonus jsonb;newbonus jsonb;entry jsonb;result jsonb:=s;el text;prior int;k text;
begin
 if auth.uid() is null or not cris_private.can_access_campaign(c,false) then raise exception 'PARANORMAL_ACCESS_DENIED';end if;
 if p->>'schema' is distinct from '1' or p#>>'{rules,id}' is distinct from 'reescritos-op2-paranormal' or p#>>'{rules,version}' is distinct from '1' then raise exception 'ADOPT_PARANORMAL_FIRST';end if;
 cost:=case n when 20 then 3 when 40 then 4 when 60 then 5 when 80 then 6 end;
 if cost is null or greatest((s->>'nex')::int,(p->>'highestNex')::int)<n or exists(select 1 from jsonb_array_elements((a->'acquisitions')||coalesce(p->'powers','[]')) x where (x->>'opportunityNex')::int=n) then raise exception 'OPPORTUNITY_UNAVAILABLE';end if;
 if (s->>'level')::int<(d#>>'{requirements,minimumLevel}')::int or (s->>'nex')::int<(d#>>'{requirements,minimumNex}')::int then raise exception 'POWER_REQUIREMENTS';end if;
 if (s#>>'{resources,pdMax}')::int<cost then raise exception 'INSUFFICIENT_PD_MAX';end if;
 if exists(select 1 from jsonb_array_elements((a->'acquisitions')||coalesce(p->'powers','[]')) x where x->>'powerId'=d->>'id' and (d->>'id'<>'aprender-ritual' or x#>>'{choices,ritualId}'=ch->>'ritualId')) then raise exception 'POWER_ALREADY_ACQUIRED';end if;
 el:=d#>>'{requirements,previousElementPowers,element}';
 if el is not null then
  select count(*) into prior from jsonb_array_elements(a->'acquisitions') x where x#>>'{definition,element}'=el and x#>>'{definition,countsForElementPrerequisites}'='true';
  if prior<(d#>>'{requirements,previousElementPowers,count}')::int then raise exception 'ELEMENT_PREREQUISITE';end if;
 end if;
 if jsonb_typeof(ch) is distinct from 'object' or exists(select 1 from jsonb_object_keys(ch) x where not exists(select 1 from jsonb_array_elements(d->'choices') y where y->>'key'=x)) then raise exception 'INVALID_POWER_CHOICES';end if;
 for v in select * from jsonb_array_elements(d->'choices') loop
  if coalesce(v->>'required','true')='true' and (jsonb_typeof(ch->(v->>'key')) is distinct from 'string' or coalesce(ch->>(v->>'key'),'')='') then raise exception 'POWER_CHOICE_REQUIRED';end if;
  if v->>'type'='element' and not (v->'options' ? coalesce(ch->>(v->>'key'),'')) then raise exception 'INVALID_ELEMENT';end if;
  if v->>'type'='ritual' and coalesce(ch->>(v->>'key'),'')='' then raise exception 'RITUAL_REQUIRED';end if;
 end loop;
 if d->>'id'='aprender-ritual' then
  select * into r from cris_private.op2_rituals where ritual_id=ch->>'ritualId' and catalog_key='reescritos-op2' and exists(select 1 from cris_private.op2_ritual_catalogs where catalog_key='reescritos-op2' and current_version='0.4.0-preliminar');
  if not found or r.min_level>(s->>'level')::int or not exists(select 1 from cris_private.op2_ritual_versions where catalog_key=r.catalog_key and ritual_id=r.ritual_id and code='BASICO' and source_enabled) then raise exception 'RITUAL_UNAVAILABLE';end if;
  if exists(select 1 from jsonb_array_elements(a->'rituals') x where x->>'id'=r.ritual_id) or coalesce(p->'rituals','[]') ? r.ritual_id or (r.ritual_id='OP2-046' and coalesce(p->'rituals','[]') ? 'descarnar') then raise exception 'RITUAL_ALREADY_KNOWN';end if;
  if not (u=auth.uid() and cris_private.can_access_campaign(c,true)) and not exists(select 1 from cris_private.op2_grimoire_read_grants g where g.campaign_id=c and g.ritual_id=r.ritual_id and g.catalog_key=r.catalog_key and g.catalog_version=(select current_version from cris_private.op2_ritual_catalogs where catalog_key=r.catalog_key) and (g.audience='campaign' or g.target_user=u) and g.variants@>array['BASICO']) then raise exception 'RITUAL_READ_APPROVAL_REQUIRED';end if;
  rit:=jsonb_build_object('id',r.ritual_id,'name',r.name,'elements',r.elements,'circle',r.adapted_circle,'minLevel',r.min_level,'pa',r.pa_original,'pd',r.pd_initial,'requirements',r.requirements,'fullEffect',r.effect_full,'halfEffect',r.effect_half,'target',r.target_and_range,'duration',r.duration,'resistance',r.resistance,'catalogVersion',(select current_version from cris_private.op2_ritual_catalogs where catalog_key=r.catalog_key),'variant','BASICO');
  a:=jsonb_set(a,'{rituals}',(a->'rituals')||jsonb_build_array(rit));
 end if;
 if d->>'id'='ritual-favorito' and not (exists(select 1 from jsonb_array_elements(a->'rituals') x where x->>'id'=ch->>'ritualId') or coalesce(p->'rituals','[]') ? (ch->>'ritualId') or (ch->>'ritualId'='OP2-046' and coalesce(p->'rituals','[]') ? 'descarnar')) then raise exception 'KNOWN_RITUAL_REQUIRED';end if;
 oldbonus:=cris_private.op2_power_bonus(s);
 entry:=jsonb_build_object('id',gen_random_uuid(),'powerId',d->>'id','catalogVersion','0.4.0-playtest','definitionVersion',d->'definitionVersion','definition',d,'opportunityNex',n,'sacrificePD',cost,'acquiredAtLevel',s->'level','acquiredAtNex',s->'nex','choices',ch,'approvedBy',auth.uid(),'approvedAt',now());
 a:=jsonb_set(a,'{acquisitions}',(a->'acquisitions')||jsonb_build_array(entry));
 result:=jsonb_set(result,'{sheetExperience,paranormalCatalog}',a);newbonus:=cris_private.op2_power_bonus(result);
 foreach k in array array['pvMax','pdMax'] loop result:=jsonb_set(result,array['resources',k],to_jsonb((s#>>array['resources',k])::int+(newbonus->>k)::int-(oldbonus->>k)::int-case when k='pdMax' then cost else 0 end));end loop;
 result:=jsonb_set(result,'{resources,pdCurrent}',to_jsonb(least((s#>>'{resources,pdCurrent}')::int,(result#>>'{resources,pdMax}')::int)));
 if (result#>>'{resources,pvMax}')::int>9999 or (result#>>'{resources,pdMax}')::int>9999 then raise exception 'RESOURCE_LIMIT';end if;
 result:=jsonb_set(result,'{sheetExperience,progression}',coalesce(s#>'{sheetExperience,progression}','[]')||jsonb_build_array(jsonb_build_object('id',entry->'id','kind','paranormal-acquisition','note',d->>'name','at',now(),'acquisition',entry-'definition','before',s->'resources','after',result->'resources')));
 return result;
end$$;
revoke all on function cris_private.op2_paranormal_plan(jsonb,jsonb,int,jsonb,uuid,uuid) from public,anon,authenticated,service_role;

create function cris_private.op2_paranormal_read(c uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare gm boolean;enabled boolean;doc jsonb;requests jsonb;
begin
 if auth.uid() is null or not cris_private.can_access_campaign(c,false) then raise exception 'PARANORMAL_ACCESS_DENIED';end if;
 gm:=cris_private.can_access_campaign(c,true);select coalesce(settings#>'{op2Paranormal,enabled}'='true',false) into enabled from public.campaigns where id=c;
 select document into doc from cris_private.op2_power_releases where version='0.4.0-playtest';
 select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'userId',r.user_id,'name',s.payload->>'name','expectedRevision',r.expected_revision,'powerId',r.power_id,'opportunityNex',r.opportunity,'choices',r.choices,'preview',r.preview,'stale',s.revision<>r.expected_revision) order by r.created_at),'[]') into requests from cris_private.op2_paranormal_requests r join public.character_sheets s on s.user_id=r.user_id and s.campaign_id=r.campaign_id where r.campaign_id=c and (gm or r.user_id=auth.uid());
 return jsonb_build_object('protocol',1,'gm',gm,'enabled',enabled,'installed',doc is not null,'backendReady',cris_private.op2_paranormal_ready(),'catalogVersion',doc->>'version','sheetRevision',(select revision from public.character_sheets where user_id=auth.uid() and campaign_id=c),'powers',case when enabled or gm then coalesce(doc->'powers','[]') else '[]'::jsonb end,'requests',requests);
end$$;
create function public.op2_paranormal_read(p_campaign_id uuid) returns jsonb language sql security invoker set search_path='' as $$select cris_private.op2_paranormal_read(p_campaign_id)$$;

create function cris_private.op2_paranormal_enable(c uuid,e boolean) returns boolean language plpgsql security definer set search_path='' as $$begin
 if auth.uid() is null or not cris_private.can_access_campaign(c,true) then raise exception 'GM_APPROVAL_REQUIRED';end if;
 if not cris_private.op2_paranormal_ready() then raise exception 'PARANORMAL_PROTECTION_UNAVAILABLE';end if;
 if e and not exists(select 1 from cris_private.op2_power_releases where version='0.4.0-playtest') then raise exception 'POWER_CATALOG_NOT_IMPORTED';end if;
 update public.campaigns set settings=jsonb_set(coalesce(settings,'{}'),'{op2Paranormal}',jsonb_build_object('enabled',e)) where id=c;return e;
end$$;
create function public.op2_paranormal_enable(p_campaign_id uuid,p_enabled boolean) returns boolean language sql security invoker set search_path='' as $$select cris_private.op2_paranormal_enable(p_campaign_id,p_enabled)$$;

create function cris_private.op2_paranormal_request(c uuid,expected bigint,power text,n int,ch jsonb,ver text) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.character_sheets%rowtype;d jsonb;planned jsonb;req uuid;
begin
 if auth.uid() is null or not cris_private.can_access_campaign(c,false) then raise exception 'PARANORMAL_ACCESS_DENIED';end if;
 if not exists(select 1 from public.campaigns where id=c and settings#>'{op2Paranormal,enabled}'='true') then raise exception 'PARANORMAL_DISABLED';end if;
 if not cris_private.op2_paranormal_ready() then raise exception 'PARANORMAL_PROTECTION_UNAVAILABLE';end if;
 if ver is distinct from '0.4.0-playtest' then raise exception 'POWER_VERSION_CONFLICT';end if;
 select * into r from public.character_sheets where user_id=auth.uid() and campaign_id=c for update;
 if not found or r.revision is distinct from expected then raise exception 'SHEET_REVISION_CONFLICT';end if;
 select x into d from cris_private.op2_power_releases v cross join lateral jsonb_array_elements(v.document->'powers') x where v.version=ver and x->>'id'=power;
 if d is null then raise exception 'POWER_NOT_FOUND';end if;
 planned:=cris_private.op2_paranormal_plan(r.payload,d,n,ch,c,r.user_id);
 insert into cris_private.op2_paranormal_requests(campaign_id,user_id,expected_revision,version,power_id,opportunity,choices,preview) values(c,r.user_id,expected,ver,power,n,ch,jsonb_build_object('name',d->>'name','before',r.payload->'resources','after',planned->'resources')) on conflict(campaign_id,user_id,opportunity) do update set expected_revision=excluded.expected_revision,version=excluded.version,power_id=excluded.power_id,choices=excluded.choices,preview=excluded.preview,created_at=now() returning id into req;
 return jsonb_build_object('requestId',req,'before',r.payload->'resources','after',planned->'resources','approved',false);
end$$;
create function public.op2_paranormal_request(p_campaign_id uuid,p_expected_revision bigint,p_power_id text,p_opportunity int,p_choices jsonb,p_catalog_version text) returns jsonb language sql security invoker set search_path='' as $$select cris_private.op2_paranormal_request(p_campaign_id,p_expected_revision,p_power_id,p_opportunity,p_choices,p_catalog_version)$$;

create function cris_private.op2_paranormal_decide(c uuid,id uuid,allow boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare q cris_private.op2_paranormal_requests%rowtype;r public.character_sheets%rowtype;d jsonb;planned jsonb;
begin
 if auth.uid() is null or not cris_private.can_access_campaign(c,true) then raise exception 'GM_APPROVAL_REQUIRED';end if;
 if not cris_private.op2_paranormal_ready() then raise exception 'PARANORMAL_PROTECTION_UNAVAILABLE';end if;
 select * into q from cris_private.op2_paranormal_requests where campaign_id=c and op2_paranormal_requests.id=op2_paranormal_decide.id for update;
 if not found then raise exception 'REQUEST_NOT_FOUND';end if;
 if not allow then delete from cris_private.op2_paranormal_requests where op2_paranormal_requests.id=q.id;return jsonb_build_object('approved',false);end if;
 if not exists(select 1 from public.campaigns where campaigns.id=c and settings#>'{op2Paranormal,enabled}'='true') then raise exception 'PARANORMAL_DISABLED';end if;
 if not exists(select 1 from public.campaign_members where campaign_id=c and user_id=q.user_id) and not exists(select 1 from public.campaigns where campaigns.id=c and owner_id=q.user_id) then raise exception 'TARGET_NOT_IN_CAMPAIGN';end if;
 select * into r from public.character_sheets where campaign_id=c and user_id=q.user_id for update;
 if not found or r.revision is distinct from q.expected_revision then raise exception 'SHEET_REVISION_CONFLICT';end if;
 select x into d from cris_private.op2_power_releases v cross join lateral jsonb_array_elements(v.document->'powers') x where v.version=q.version and x->>'id'=q.power_id;
 planned:=cris_private.op2_paranormal_plan(r.payload,d,q.opportunity,q.choices,c,q.user_id);
 planned:=jsonb_set(planned,'{sheetExperience,paranormalWriteRevision}',to_jsonb(r.revision+1));
 insert into cris_private.op2_paranormal_authority values(c,q.user_id,planned#>'{sheetExperience,paranormalCatalog}') on conflict(campaign_id,user_id) do update set projection=excluded.projection;
 update public.character_sheets set payload=planned,revision=revision+1,updated_at=now() where campaign_id=c and user_id=q.user_id;
 delete from cris_private.op2_paranormal_requests where op2_paranormal_requests.id=q.id;
 return jsonb_build_object('approved',true,'userId',q.user_id,'campaignId',c,'revision',r.revision+1,'payload',planned);
end$$;
create function public.op2_paranormal_decide(p_campaign_id uuid,p_request_id uuid,p_allow boolean) returns jsonb language sql security invoker set search_path='' as $$select cris_private.op2_paranormal_decide(p_campaign_id,p_request_id,p_allow)$$;
revoke all on function cris_private.op2_paranormal_read(uuid),public.op2_paranormal_read(uuid) from public,anon,authenticated,service_role;
grant execute on function cris_private.op2_paranormal_read(uuid),public.op2_paranormal_read(uuid) to authenticated;
revoke all on function cris_private.op2_paranormal_enable(uuid,boolean),public.op2_paranormal_enable(uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function cris_private.op2_paranormal_enable(uuid,boolean),public.op2_paranormal_enable(uuid,boolean) to authenticated;
revoke all on function cris_private.op2_paranormal_request(uuid,bigint,text,int,jsonb,text),public.op2_paranormal_request(uuid,bigint,text,int,jsonb,text) from public,anon,authenticated,service_role;
grant execute on function cris_private.op2_paranormal_request(uuid,bigint,text,int,jsonb,text),public.op2_paranormal_request(uuid,bigint,text,int,jsonb,text) to authenticated;
revoke all on function cris_private.op2_paranormal_decide(uuid,uuid,boolean),public.op2_paranormal_decide(uuid,uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function cris_private.op2_paranormal_decide(uuid,uuid,boolean),public.op2_paranormal_decide(uuid,uuid,boolean) to authenticated;

-- Extend existing filters; read authorization still does not grant learning.
create or replace function cris_private.op2_grimoire_read(c uuid,q text,element text,circle int,max_level int,learning text,skip int,take int)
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
 coalesce((own#>'{sheetExperience,paranormal,rituals}') ? r.ritual_id,false) or (r.ritual_id='OP2-046' and coalesce((own#>'{sheetExperience,paranormal,rituals}') ? 'descarnar',false)) registered,
 exists(select 1 from jsonb_array_elements(coalesce(own#>'{sheetExperience,paranormalCatalog,rituals}','[]')) x where x->>'id'=r.ritual_id) learned
 from cris_private.op2_rituals r where r.catalog_key='reescritos-op2'
 ), filtered as (
 select * from visible r where (gm or cardinality(allowed)>0)
 and (coalesce(q,'')='' or strpos(lower(r.name||' '||coalesce(r.description,'')||' '||r.effect_full),lower(q))>0)
 and (element is null or element=any(r.elements)) and (circle is null or circle=r.adapted_circle) and (max_level is null or r.min_level<=max_level)
 and (learning='all' or learning='unlearned' and not learned or learning='registered' and registered or learning='learned' and learned)
 ), page as (select * from filtered order by name,ritual_id offset skip limit take)
 select jsonb_build_object('protocol',1,'gm',gm,'catalogVersion',ver,'learningEnabled',coalesce((select settings#>'{op2Paranormal,enabled}'='true' from public.campaigns where id=c),false),'total',(select count(*) from filtered),'readers',readers,'items',coalesce(jsonb_agg(jsonb_build_object(
 'id',r.ritual_id,'name',r.name,'elements',r.elements,'circle',r.adapted_circle,'minLevel',r.min_level,'description',r.description,'pa',r.pa_original,'pd',r.pd_initial,'target',r.target_and_range,'duration',r.duration,'resistance',r.resistance,'requirements',r.requirements,'fullEffect',r.effect_full,'halfEffect',r.effect_half,'exclusive',r.exclusive_character_key is not null,'validationStatus',r.validation_status,
 'status',case when r.learned then 'learned' when r.registered then 'registered' when gm and not r.campaign_read and r.reader_count=0 then 'unapproved' when lev is not null and lev<r.min_level then 'blocked' else 'available' end,
 'campaignRead',case when gm then r.campaign_read else null end,'readerCount',case when gm then r.reader_count else null end,
 'variants',(select coalesce(jsonb_agg(jsonb_build_object('code',v.code,'sourceEnabled',v.source_enabled,'minLevel',v.min_level,'pa',v.pa_original,'pd',v.pd_initial,'fullEffect',v.effect_full,'halfEffect',v.effect_half,'status',v.validation_status) order by v.code),'[]') from cris_private.op2_ritual_versions v where v.catalog_key=r.catalog_key and v.ritual_id=r.ritual_id and (gm or v.source_enabled and v.code=any(r.allowed)))
 ) order by r.name,r.ritual_id),'[]')) into result from page r;
 return result;
end$$;

-- Independent RLS barrier protects approved history if a trigger is accidentally disabled.
create function cris_private.op2_paranormal_writable(s jsonb,c uuid,u uuid) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid()=u and cris_private.can_access_campaign(c,false) and nullif(s#>'{sheetExperience,paranormalCatalog}','null'::jsonb) is not distinct from (select projection from cris_private.op2_paranormal_authority where campaign_id=c and user_id=u)
$$;
create function cris_private.op2_paranormal_deletable(c uuid,u uuid) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid()=u and not exists(select 1 from cris_private.op2_paranormal_authority where campaign_id=c and user_id=u)
$$;
revoke all on function cris_private.op2_paranormal_writable(jsonb,uuid,uuid),cris_private.op2_paranormal_deletable(uuid,uuid) from public,anon,service_role;
grant execute on function cris_private.op2_paranormal_writable(jsonb,uuid,uuid),cris_private.op2_paranormal_deletable(uuid,uuid) to authenticated;
create policy op2_paranormal_insert_guard on public.character_sheets as restrictive for insert to authenticated with check(cris_private.op2_paranormal_writable(payload,campaign_id,user_id));
create policy op2_paranormal_update_guard on public.character_sheets as restrictive for update to authenticated using(cris_private.op2_paranormal_writable(payload,campaign_id,user_id)) with check(cris_private.op2_paranormal_writable(payload,campaign_id,user_id));
create policy op2_paranormal_delete_guard on public.character_sheets as restrictive for delete to authenticated using(cris_private.op2_paranormal_deletable(campaign_id,user_id));
create function cris_private.op2_paranormal_ready() returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from pg_trigger where tgrelid='public.character_sheets'::regclass and tgname='op2_paranormal_catalog_guard' and tgenabled='O') and exists(select 1 from pg_class where oid='public.character_sheets'::regclass and relrowsecurity) and (select count(*)=3 from pg_policy where polrelid='public.character_sheets'::regclass and not polpermissive and polname in ('op2_paranormal_insert_guard','op2_paranormal_update_guard','op2_paranormal_delete_guard'))
$$;
revoke all on function cris_private.op2_paranormal_ready() from public,anon,service_role;
grant execute on function cris_private.op2_paranormal_ready() to authenticated;

notify pgrst, 'reload schema';
