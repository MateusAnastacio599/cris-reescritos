-- B3 server gate. No existing sheet/campaign is updated by installing this migration.
-- Run as postgres after review. Client activation also requires campaign opt-in.
do $$begin if current_user <> 'postgres' then raise exception 'INSTALL_AS_POSTGRES';end if;end$$;
create function cris_private.op2_vocation_catalog() returns jsonb language sql immutable security invoker set search_path='' as $$ select $catalog$[{"id":"espadachim","version":"1.1","name":"Espadachim","status":"playtest","maxLevel":5,"recommendedSkills":["Luta","Acrobacia","Percepção"],"proficiencies":["katana"],"milestones":[{"id":"danca","characterLevel":1,"abilityRefs":["danca","vorazes","guarda"],"consumesTraining":false},{"id":"controle","characterLevel":5,"abilityRefs":["tecnica"],"consumesTraining":false}],"abilities":[{"id":"danca","name":"Dança das Duas Lâminas","cost":"Sem ação ou PD","description":"Pode empunhar uma katana em cada mão, ignorando a exigência habitual de empunhadura para essa combinação. No início de cada rodada, escolha uma postura disponível. Ela permanece até o início da próxima rodada; alternar não consome ação nem PD.","requirements":{"weapons":["katana","katana"]}},{"id":"vorazes","name":"Lâminas Vorazes · Postura Ofensiva","cost":"Sem PD","description":"Realize dois ataques independentes, um com cada katana, em uma única ação Atacar. Cada acerto causa RB + modificador de dano da respectiva katana. Ambos os testes de Luta diminuem um passo. Recebe +2 de dano de cada ataque direto que a acerte; não se aplica a efeitos ambientais, dano contínuo ou outras fontes.","effects":{"attacks":2,"damageDie":"RB","fightStepDelta":-1,"incomingDirectAttackDamage":2}},{"id":"guarda","name":"Guarda Cruzada · Postura Defensiva","cost":"Uma guarda por rodada","description":"Realize um ataque normal com RA + modificador da katana. Uma vez por rodada, antes da rolagem de um ataque que possa perceber, prepare sua guarda: sem oposição, a DT para acertá-la aumenta em +2 somente naquele ataque; em teste oposto de Luta, após rolar, pode repetir o dado correspondente à RB e manter o novo resultado. Os dois benefícios compartilham a mesma utilização. Não concede ação Defender-se adicional e não recebe as penalidades da postura Ofensiva.","effects":{"damageDie":"RA","guardUsesPerRound":1,"unopposedDT":2,"opposedReroll":"RB","extraDefendAction":false}},{"id":"tecnica","name":"Lâmina e Controle · Postura Técnica","cost":"2 PD · uma sequência por rodada","description":"Ao realizar a ação Atacar, pode gastar 2 PD e fazer uma manobra corpo a corpo válida com uma katana. Se funcionar, ataque imediatamente com a segunda katana o mesmo alvo; um acerto causa RB + modificador dessa arma. Se a manobra falhar, a sequência termina e os 2 PD são consumidos. Uma sequência por rodada. Fora dela, pode realizar um ataque normal com RA + modificador da katana.","effects":{"pd":2,"usesPerRound":1,"requiresSuccessfulManeuver":true,"damageDie":"RB","normalDamageDie":"RA"}}]}]$catalog$::jsonb $$;
revoke all on function cris_private.op2_vocation_catalog() from public,anon,authenticated;

create function cris_private.op2_vocation_member(c uuid, gm boolean default false) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (exists(select 1 from public.campaigns where id=c and owner_id=auth.uid()) or exists(select 1 from public.campaign_members where campaign_id=c and user_id=auth.uid() and (not gm or role='gm')))
$$;
revoke all on function cris_private.op2_vocation_member(uuid,boolean) from public,anon,authenticated;

create function cris_private.op2_vocation_projection(s jsonb) returns jsonb language sql immutable security invoker set search_path='' as $$
 select jsonb_build_object('version',s#>'{sheetExperience,version}','state',s#>'{sheetExperience,contracts,vocation}','domain',s#>'{sheetExperience,contracts,domains,vocation}','legacy',s#>'{sheetExperience,vocationId}',
 'abilities',(select coalesce(jsonb_agg(a),'[]') from jsonb_array_elements(coalesce(s->'abilities','[]')) a where a#>>'{acquisition,source,associationId}' is not null or a#>>'{activation,associationId}' is not null),
 'history',(select coalesce(jsonb_agg(e),'[]') from jsonb_array_elements(coalesce(s#>'{sheetExperience,progression}','[]')) e where e->>'kind' like 'vocation-%'))
$$;
revoke all on function cris_private.op2_vocation_projection(jsonb) from public,anon,authenticated;

-- The existing v8 passives that can affect resource maxima. Level gains and
-- manual adjustments cancel in a same-level before/after comparison.
create function cris_private.op2_vocation_resource_basis(s jsonb) returns jsonb language plpgsql immutable security invoker set search_path='' as $$
declare a jsonb; pv int:=(substring(s#>>'{attributes,fisico}' from 2))::int; pd int:=(substring(s#>>'{attributes,emocao}' from 2))::int; t int:=case when (s->>'level')::int>=10 then 3 when (s->>'level')::int>=7 then 2 when (s->>'level')::int>=4 then 1 else 0 end;
begin
 if exists(select 1 from jsonb_array_elements(s->'abilities') x where x->>'catalogId'='guardiao' and (x#>>'{activation,associationId}' is null or x#>'{activation,active}' is distinct from 'false'::jsonb)) then pv:=pv+(2+t)*case when exists(select 1 from jsonb_array_elements(s->'abilities') x where x->>'catalogId'='guardiao' and x->>'upgraded'='true' and (x#>>'{activation,associationId}' is null or x#>'{activation,active}' is distinct from 'false'::jsonb)) then 2 else 1 end;end if;
 if exists(select 1 from jsonb_array_elements(s->'abilities') x where x->>'catalogId'='oportunista' and (x#>>'{activation,associationId}' is null or x#>'{activation,active}' is distinct from 'false'::jsonb)) then pd:=pd+2+t;end if;
 if exists(select 1 from jsonb_array_elements(s->'abilities') x where x->>'catalogId'='vocation-resoluto' and (x#>>'{activation,associationId}' is null or x#>'{activation,active}' is distinct from 'false'::jsonb)) then pd:=pd+6;end if;
 if exists(select 1 from jsonb_array_elements(coalesce(s->'abilities','[]')) x where x->>'catalogId'='vocation-cientista' and x->>'upgraded'='true' and not (x#>>'{activation,associationId}' is not null and x#>'{activation,active}'='false'::jsonb)) then pd:=pd+(substring(s#>>'{attributes,mente}' from 2))::int-(substring(s#>>'{attributes,emocao}' from 2))::int; end if;
 return jsonb_build_object('pv',pv,'pd',pd);
end $$;
revoke all on function cris_private.op2_vocation_resource_basis(jsonb) from public,anon,authenticated;

create function cris_private.op2_vocation_grants(s jsonb,stamp timestamptz,context text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare v jsonb:=s#>'{sheetExperience,contracts,vocation}'; d jsonb; m jsonb; a jsonb; aid text; rid text; grant_record jsonb; level int:=(s->>'level')::int;
begin
 select value into d from jsonb_array_elements(cris_private.op2_vocation_catalog()) where value->>'id'=v#>>'{active,definition,id}' and value->>'version'=v#>>'{active,definition,version}';
 if d is null then raise exception 'UNSUPPORTED_VOCATION_VERSION'; end if;
 for m in select value from jsonb_array_elements(d->'milestones') loop
  if (m->>'characterLevel')::int>level or (v#>'{active,milestones}') ? (m->>'id') then continue; end if;
  for aid in select jsonb_array_elements_text(m->'abilityRefs') loop
   select value into a from jsonb_array_elements(d->'abilities') where value->>'id'=aid;
   rid:='vocation:'||(v#>>'{active,id}')||':'||(m->>'id')||':'||aid;
   if exists(select 1 from jsonb_array_elements(s->'abilities') x where x->>'id'=rid) then raise exception 'DUPLICATE_VOCATION_GRANT'; end if;
   grant_record:=jsonb_build_object('id',rid,'catalogId','special:'||(d->>'id')||':'||(d->>'version')||':'||aid,'name',a->>'name','description',a->>'description','cost',a->>'cost','atLevel',level,'provenance','homebrew','sourceRules',jsonb_build_object('id',d->>'id','version',d->>'version','status','playtest'),
    'activation',jsonb_build_object('active',true,'associationId',v#>>'{active,id}'),
    'acquisition',jsonb_build_object('schema',1,'key',rid,'nature','vocation','origin','automatic-milestone','level',level,'at',stamp,'source',jsonb_build_object('reference',m->>'id','associationId',v#>>'{active,id}','milestoneId',m->>'id','context',context),'rules',jsonb_build_object('domain','vocation','id','reescritos-vocations','version',1),'choices','{}'::jsonb));
   s:=jsonb_set(s,'{abilities}',(s->'abilities')||jsonb_build_array(grant_record));
  end loop;
  v:=jsonb_set(v,'{active,milestones}',(v#>'{active,milestones}')||jsonb_build_array(m->>'id'));
  s:=jsonb_set(s,'{sheetExperience,progression}',coalesce(s#>'{sheetExperience,progression}','[]')||jsonb_build_array(jsonb_build_object('id','vocation-milestone:'||(v#>>'{active,id}')||':'||(m->>'id'),'kind','vocation-milestone','at',stamp,'level',level,'milestoneLevel',(m->>'characterLevel')::int,'associationId',v#>>'{active,id}','definition',v#>'{active,definition}','milestoneId',m->>'id','context',context)));
 end loop;
 return jsonb_set(s,'{sheetExperience,contracts,vocation}',v);
end $$;
revoke all on function cris_private.op2_vocation_grants(jsonb,timestamptz,text) from public,anon,authenticated;

create function cris_private.op2_guard_specialized_sheet() returns trigger language plpgsql security invoker set search_path='' as $$
declare p jsonb;
begin
 -- SECURITY DEFINER entrypoints below are postgres-owned, explicitly authorized
 -- and construct approved state. A JWT field or a custom GUC cannot change this role.
 if current_user in ('postgres','service_role') then if TG_OP='DELETE' then return OLD; else return NEW; end if; end if;
 if TG_OP in ('UPDATE','DELETE') and OLD.payload#>'{sheetExperience,contracts,vocation}' is not null and OLD.payload#>'{sheetExperience,contracts,vocation}'<>'null'::jsonb then raise exception 'SPECIALIZED_SHEET_REQUIRES_PROTOCOL_2_RPC'; end if;
 if TG_OP='DELETE' then return OLD; end if;
 p:=NEW.payload;
 if (p#>>'{sheetExperience,version}')::int>1 or (p#>'{sheetExperience,contracts,vocation}' is not null and p#>'{sheetExperience,contracts,vocation}'<>'null'::jsonb)
  or p#>>'{sheetExperience,contracts,domains,vocation,id}'='reescritos-vocations'
  or exists(select 1 from jsonb_array_elements(coalesce(p->'abilities','[]')) a where a->>'catalogId' like 'special:%' or a#>>'{acquisition,source,associationId}' is not null or a#>>'{activation,associationId}' is not null)
 then raise exception 'UNAUTHORIZED_SPECIALIZED_PAYLOAD'; end if;
 return NEW;
end $$;
revoke all on function cris_private.op2_guard_specialized_sheet() from public,anon,authenticated;
create trigger op2_specialized_sheet_guard before insert or update or delete on public.character_sheets for each row execute function cris_private.op2_guard_specialized_sheet();

create function cris_private.op2_vocation_capability(c uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not cris_private.op2_vocation_member(c,false) then raise exception 'CAMPAIGN_ACCESS_DENIED'; end if;
 return jsonb_build_object('protocol',2,'guard',exists(select 1 from pg_trigger where tgrelid='public.character_sheets'::regclass and tgname='op2_specialized_sheet_guard' and tgenabled='O'),'enabled',(select settings#>'{op2Vocations,enabled}'='true'::jsonb from public.campaigns where id=c),'definitions',(select coalesce(settings#>'{op2Vocations,definitions}','[]'::jsonb) from public.campaigns where id=c),'gm',cris_private.op2_vocation_member(c,true));
end $$;
create function public.op2_vocation_capability(p_campaign_id uuid) returns jsonb language sql security invoker set search_path='' as $$ select cris_private.op2_vocation_capability(p_campaign_id) $$;
revoke all on function cris_private.op2_vocation_capability(uuid), public.op2_vocation_capability(uuid) from public,anon;
grant execute on function cris_private.op2_vocation_capability(uuid), public.op2_vocation_capability(uuid) to authenticated;

create function cris_private.op2_vocation_enable(c uuid,enabled boolean) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not cris_private.op2_vocation_member(c,true) then raise exception 'GM_APPROVAL_REQUIRED'; end if;
 update public.campaigns set settings=jsonb_set(settings,'{op2Vocations}',coalesce(settings->'op2Vocations','{}')||jsonb_build_object('enabled',enabled,'definitions',(select jsonb_agg(jsonb_build_object('id',d->>'id','version',d->>'version')) from jsonb_array_elements(cris_private.op2_vocation_catalog()) d))) where id=c;
 return cris_private.op2_vocation_capability(c);
end $$;
create function public.op2_vocation_enable(p_campaign_id uuid,p_enabled boolean) returns jsonb language sql security invoker set search_path='' as $$ select cris_private.op2_vocation_enable(p_campaign_id,p_enabled) $$;
revoke all on function cris_private.op2_vocation_enable(uuid,boolean),public.op2_vocation_enable(uuid,boolean) from public,anon;
grant execute on function cris_private.op2_vocation_enable(uuid,boolean),public.op2_vocation_enable(uuid,boolean) to authenticated;

create function cris_private.op2_save_specialized_sheet(c uuid,u uuid,expected bigint,candidate jsonb,protocol int) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.character_sheets%rowtype; result jsonb; lev int;
begin
 if auth.uid() is null or auth.uid()<>u or not cris_private.op2_vocation_member(c,false) then raise exception 'SHEET_ACCESS_DENIED'; end if;
 select * into r from public.character_sheets where user_id=u and campaign_id=c for update;
 if not found or r.revision is distinct from expected then raise exception 'SHEET_REVISION_CONFLICT'; end if;
 if not exists(select 1 from pg_trigger where tgrelid='public.character_sheets'::regclass and tgname='op2_specialized_sheet_guard' and tgenabled='O') then raise exception 'PROTECTION_UNAVAILABLE';end if;
 if protocol is distinct from 2 or candidate#>'{sheetExperience,version}' is distinct from '2'::jsonb or r.payload#>'{sheetExperience,contracts,vocation,schema}' is distinct from '2'::jsonb then raise exception 'CLIENT_UPGRADE_REQUIRED'; end if;
 if cris_private.op2_vocation_projection(candidate) is distinct from cris_private.op2_vocation_projection(r.payload) then raise exception 'PROTECTED_VOCATION_DATA_CHANGED'; end if;
 if exists(select 1 from jsonb_array_elements(coalesce(candidate->'abilities','[]')) a where a->>'catalogId' like 'special:%' and a#>>'{acquisition,source,associationId}' is null) then raise exception 'UNAUTHORIZED_SPECIALIZED_PAYLOAD'; end if;
 lev:=(candidate->>'level')::int;if lev is null or lev<(r.payload->>'level')::int or lev>(r.payload->>'level')::int+1 or lev>10 then raise exception 'INVALID_LEVEL_TRANSITION'; end if;
 if candidate#>'{sheetExperience,contracts,schema}' is distinct from '1'::jsonb or candidate#>>'{sheetExperience,contracts,domains,vocation,id}' is distinct from 'reescritos-vocations' or candidate#>'{sheetExperience,contracts,domains,vocation,version}' is distinct from '1'::jsonb then raise exception 'UNSUPPORTED_RULES_VERSION';end if;
 if candidate#>>'{sheetExperience,rules,id}' is distinct from 'vulcan-v8' or candidate#>'{sheetExperience,rules,version}' is distinct from '8'::jsonb or candidate#>>'{sheetExperience,contracts,domains,mundane,id}' is distinct from 'vulcan-v8' or candidate#>'{sheetExperience,contracts,domains,mundane,version}' is distinct from '8'::jsonb or candidate#>>'{sheetExperience,contracts,domains,abilities,id}' is distinct from 'vulcan-abilities' or candidate#>'{sheetExperience,contracts,domains,abilities,version}' is distinct from '8'::jsonb then raise exception 'UNSUPPORTED_RULES_VERSION';end if;
 if jsonb_typeof(candidate->'resources') is distinct from 'object' then raise exception 'INVALID_RESOURCES'; end if;
 result:=cris_private.op2_vocation_grants(candidate,clock_timestamp(),'level');
 if octet_length(result::text)>3145728 then raise exception 'SHEET_TOO_LARGE'; end if;
 update public.character_sheets set payload=result,revision=revision+1,updated_at=clock_timestamp() where user_id=u;
 return jsonb_build_object('userId',u,'campaignId',c,'payload',result,'revision',expected+1);
end $$;
create function public.op2_save_specialized_sheet(p_campaign_id uuid,p_user_id uuid,p_expected_revision bigint,p_payload jsonb,p_protocol int) returns jsonb language sql security invoker set search_path='' as $$ select cris_private.op2_save_specialized_sheet(p_campaign_id,p_user_id,p_expected_revision,p_payload,p_protocol) $$;
revoke all on function cris_private.op2_save_specialized_sheet(uuid,uuid,bigint,jsonb,int),public.op2_save_specialized_sheet(uuid,uuid,bigint,jsonb,int) from public,anon;
grant execute on function cris_private.op2_save_specialized_sheet(uuid,uuid,bigint,jsonb,int),public.op2_save_specialized_sheet(uuid,uuid,bigint,jsonb,int) to authenticated;

create function cris_private.op2_vocation_transition(c uuid,u uuid,expected bigint,request text,resolutions jsonb,confirm boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.character_sheets%rowtype; s jsonb; v jsonb; oldv jsonb; a jsonb; decision jsonb; list jsonb:='[]'; candidates jsonb:='[]'; retired jsonb:='[]'; parentids text[]; stamp timestamptz:=clock_timestamp(); assoc text; oldassoc text; independent boolean; exclusive boolean; candidate boolean; needs boolean; definition jsonb; beforebasis jsonb; afterbasis jsonb; k text; delta int;
begin
 if not exists(select 1 from pg_trigger where tgrelid='public.character_sheets'::regclass and tgname='op2_specialized_sheet_guard' and tgenabled='O') then raise exception 'PROTECTION_UNAVAILABLE';end if;
 if auth.uid() is null or not cris_private.op2_vocation_member(c,false) or (auth.uid()<>u and not cris_private.op2_vocation_member(c,true)) then raise exception 'SHEET_ACCESS_DENIED'; end if;
 if confirm and not cris_private.op2_vocation_member(c,true) then raise exception 'GM_APPROVAL_REQUIRED'; end if;
 if (select settings#>'{op2Vocations,enabled}' from public.campaigns where id=c) is distinct from 'true'::jsonb then raise exception 'VOCATIONS_DISABLED_FOR_CAMPAIGN'; end if;
 select * into r from public.character_sheets where user_id=u and campaign_id=c for update;
 if not found or r.revision is distinct from expected then raise exception 'SHEET_REVISION_CONFLICT'; end if;
 if r.payload#>>'{sheetExperience,vocationRequest,id}' is distinct from request then raise exception 'INVALID_VOCATION_REQUEST';end if;
 select value into definition from jsonb_array_elements(cris_private.op2_vocation_catalog()) where value->>'id'=r.payload#>>'{sheetExperience,vocationRequest,definition,id}' and value->>'version'=r.payload#>>'{sheetExperience,vocationRequest,definition,version}';
 if definition is null or not exists(select 1 from public.campaigns c2,jsonb_array_elements(coalesce(c2.settings#>'{op2Vocations,definitions}','[]')) d where c2.id=c and d->>'id'=definition->>'id' and d->>'version'=definition->>'version') then raise exception 'UNAPPROVED_VOCATION_DEFINITION';end if;
 if r.payload#>>'{sheetExperience,rules,id}' is distinct from 'vulcan-v8' or r.payload#>'{sheetExperience,rules,version}' is distinct from '8'::jsonb or r.payload#>>'{sheetExperience,contracts,domains,mundane,id}' is distinct from 'vulcan-v8' or r.payload#>'{sheetExperience,contracts,domains,mundane,version}' is distinct from '8'::jsonb or r.payload#>>'{sheetExperience,contracts,domains,abilities,id}' is distinct from 'vulcan-abilities' or r.payload#>'{sheetExperience,contracts,domains,abilities,version}' is distinct from '8'::jsonb or r.payload#>'{sheetExperience,creation}'='true'::jsonb then raise exception 'COMPLETE_CHARACTER_BEFORE_ASSIGNMENT'; end if;
 if exists(select 1 from jsonb_array_elements(coalesce(r.payload->'abilities','[]')) z where z#>'{acquisition,schema}' is distinct from '1'::jsonb or exists(select 1 from jsonb_array_elements(coalesce(z->'upgrades','[]')) x where x#>'{acquisition,schema}' is distinct from '1'::jsonb)) then raise exception 'PREPARE_LEGACY_CONTRACTS_BEFORE_ASSIGNMENT';end if;
 s:=r.payload;oldv:=s#>'{sheetExperience,contracts,vocation}';
 if (s->>'level') is null or (s->>'level')::int not between 1 and 10 then raise exception 'INVALID_CHARACTER_LEVEL';end if;
 if s#>'{sheetExperience,contracts,schema}' is distinct from '1'::jsonb or not coalesce(((s#>>'{sheetExperience,contracts,domains,vocation,id}'='vulcan-vocations' and s#>'{sheetExperience,contracts,domains,vocation,version}'='8'::jsonb) or (oldv->>'schema'='2' and s#>>'{sheetExperience,contracts,domains,vocation,id}'='reescritos-vocations' and s#>'{sheetExperience,contracts,domains,vocation,version}'='1'::jsonb)),false) then raise exception 'UNSUPPORTED_RULES_VERSION';end if;
 if oldv#>>'{active,definition,id}'=definition->>'id' and oldv#>>'{active,definition,version}'=definition->>'version' then raise exception 'VOCATION_ALREADY_ACTIVE'; end if;
 if oldv is not null and oldv<>'null'::jsonb and oldv->>'schema'<>'2' then raise exception 'LEGACY_ASSOCIATION_RECONCILIATION_REQUIRED'; end if;
 oldassoc:=coalesce(oldv#>>'{active,id}','legacy:'||gen_random_uuid()::text);assoc:=gen_random_uuid()::text;
 select array_agg(x->>'grantedAbilityId') into parentids from jsonb_array_elements(s->'abilities') x where x->>'vulcanSlot' in ('vocation','explorer');
 for a in select value from jsonb_array_elements(s->'abilities') loop
  candidate:=case when oldv->>'schema'='2' then a#>>'{acquisition,source,associationId}'=oldassoc and a#>'{activation,active}' is distinct from 'false'::jsonb else a->>'vulcanSlot' in ('vocation','explorer') or a#>>'{acquisition,nature}'='vocation' or a->>'catalogId' like 'vocation-%' or a->>'id'=any(parentids) end;
  if coalesce(candidate,false) then
   independent:=coalesce(a#>>'{acquisition,origin}' in ('training','reward','transcend'),false);exclusive:=coalesce(oldv->>'schema'='2' or (a#>>'{acquisition,origin}'='creation' and (a#>>'{acquisition,source,reference}'='vocation:'||(s#>>'{sheetExperience,vocationId}') or a->>'id'=any(parentids))),false);needs:=not independent and not exclusive;decision:=resolutions->(a->>'id');
   candidates:=candidates||jsonb_build_array(jsonb_build_object('id',a->>'id','name',a->>'name','independent',independent,'exclusive',exclusive,'needsReconciliation',coalesce(needs,true)));
   if independent then if decision->>'action'='retire' then raise exception 'INDEPENDENT_ABILITY_MUST_BE_PRESERVED'; end if;
   elsif oldv->>'schema'='2' then decision:=jsonb_build_object('action','retire');
   elsif decision->>'action' not in ('keep','retire') or decision is null then if confirm then raise exception 'RESOLVE_EVERY_PREVIOUS_GRANT'; end if;decision:=jsonb_build_object('action','keep');
   end if;
   if exclusive and decision->>'action'='keep' and confirm then raise exception 'ASSOCIATED_ABILITY_MUST_BE_RETIRED';end if;
   if needs and confirm and coalesce(length(btrim(decision->>'note')),0)=0 then raise exception 'EXPLICIT_LEGACY_RECONCILIATION_REQUIRED'; end if;
   if decision->>'action'='retire' then
    if a->>'catalogId' in ('vocation-dedicado','quebrar-limites') then raise exception 'RECONCILE_PERMANENT_SKILL_ATTRIBUTE_GAINS_FIRST'; end if;
    a:=a||jsonb_build_object('activation',jsonb_build_object('active',false,'associationId',oldassoc,'retiredAt',stamp,'approvedBy',auth.uid(),'reconciliation',decision));retired:=retired||jsonb_build_array(a->>'id');
   end if;
  end if;
  list:=list||jsonb_build_array(a);
 end loop;
 beforebasis:=cris_private.op2_vocation_resource_basis(s);s:=jsonb_set(s,'{abilities}',list);afterbasis:=cris_private.op2_vocation_resource_basis(s);
 foreach k in array array['pv','pd'] loop
  delta:=(afterbasis->>k)::int-(beforebasis->>k)::int;
  s:=jsonb_set(s,array['resources',k||'Max'],to_jsonb(greatest(0,(s#>>array['resources',k||'Max'])::int+delta)));
  s:=jsonb_set(s,array['resources',k||'Current'],to_jsonb(greatest(0,(s#>>array['resources',k||'Current'])::int+delta)));
 end loop;
 v:=coalesce(oldv,'{}'::jsonb)||jsonb_build_object('schema',2,'active',jsonb_build_object('id',assoc,'definition',jsonb_build_object('id',definition->>'id','version',definition->>'version'),'assignedAt',stamp,'assignedLevel',(s->>'level')::int,'approvedBy',auth.uid(),'requestId',request,'milestones','[]'::jsonb,'choices','{}'::jsonb,'state','{}'::jsonb),
 'history',coalesce(oldv->'history','[]')||jsonb_build_array(jsonb_build_object('id',oldassoc,'retiredAt',stamp,'retiredAbilityIds',retired,'previous',coalesce(oldv->'active',jsonb_build_object('legacyVocationId',s#>'{sheetExperience,vocationId}','assignedAt',null,'choices',s#>'{sheetExperience,vulcan,choices}')),'resolutions',resolutions)));
 s:=jsonb_set(s,'{sheetExperience}',(s->'sheetExperience')-'vocationId'-'vocationRequest');
 s:=jsonb_set(s,'{sheetExperience,version}','2');
 s:=jsonb_set(s,'{sheetExperience,contracts}',coalesce(s#>'{sheetExperience,contracts}',jsonb_build_object('schema',1,'domains',jsonb_build_object('mundane',jsonb_build_object('id','vulcan-v8','version',8),'abilities',jsonb_build_object('id','vulcan-abilities','version',8))))||jsonb_build_object('vocation',v));
 s:=jsonb_set(s,'{sheetExperience,contracts,domains,vocation}',jsonb_build_object('id','reescritos-vocations','version',1));
 s:=jsonb_set(s,'{sheetExperience,progression}',coalesce(s#>'{sheetExperience,progression}','[]')||jsonb_build_array(jsonb_build_object('id','vocation-assigned:'||assoc,'kind','vocation-assigned','at',stamp,'level',(s->>'level')::int,'approvedBy',auth.uid(),'associationId',assoc,'previousAssociationId',oldassoc,'requestId',request,'resolutions',resolutions,'resourcesBefore',r.payload->'resources')));
 s:=jsonb_set(s,'{occupation}',to_jsonb(definition->>'name'));s:=cris_private.op2_vocation_grants(s,stamp,'association');
 if octet_length(s::text)>3145728 then raise exception 'SHEET_TOO_LARGE'; end if;
 if confirm then update public.character_sheets set payload=s,revision=revision+1,updated_at=stamp where user_id=u;end if;
 return jsonb_build_object('userId',u,'campaignId',c,'revision',expected+case when confirm then 1 else 0 end,'payload',s,'candidates',candidates,'confirmed',confirm);
end $$;
create function public.op2_vocation_transition(p_campaign_id uuid,p_user_id uuid,p_expected_revision bigint,p_request_id text,p_resolutions jsonb,p_confirm boolean default false) returns jsonb language sql security invoker set search_path='' as $$ select cris_private.op2_vocation_transition(p_campaign_id,p_user_id,p_expected_revision,p_request_id,p_resolutions,p_confirm) $$;
revoke all on function cris_private.op2_vocation_transition(uuid,uuid,bigint,text,jsonb,boolean),public.op2_vocation_transition(uuid,uuid,bigint,text,jsonb,boolean) from public,anon;
grant execute on function cris_private.op2_vocation_transition(uuid,uuid,bigint,text,jsonb,boolean),public.op2_vocation_transition(uuid,uuid,bigint,text,jsonb,boolean) to authenticated;
