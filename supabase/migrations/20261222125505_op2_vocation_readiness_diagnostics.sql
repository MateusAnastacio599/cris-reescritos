do $$begin
 if current_user<>'postgres' then raise exception 'INSTALL_AS_POSTGRES';end if;
 if to_regprocedure('public.op2_vocation_capability(uuid)') is null or to_regprocedure('cris_private.op2_legacy_sheet_writable(jsonb)') is null then raise exception 'INSTALL_B3_AND_B3H_FIRST';end if;
end$$;
-- Apply after B3 and B3-H. No character/campaign data changed.
create function cris_private.op2_vocation_backend_ready() returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from pg_trigger where tgrelid='public.character_sheets'::regclass and tgname='op2_specialized_sheet_guard' and tgenabled='O')
 and exists(select 1 from pg_class where oid='public.character_sheets'::regclass and relrowsecurity)
 and (select count(*)=3 from pg_policy where polrelid='public.character_sheets'::regclass and not polpermissive and polname in ('op2_legacy_insert_only','op2_legacy_update_only','op2_legacy_delete_only'))
$$;
revoke all on function cris_private.op2_vocation_backend_ready() from public,anon,authenticated;
create or replace function cris_private.op2_vocation_capability(c uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not cris_private.op2_vocation_member(c,false) then raise exception 'CAMPAIGN_ACCESS_DENIED'; end if;
 return jsonb_build_object('protocol',2,'rlsGuard',cris_private.op2_vocation_backend_ready(),'guard',cris_private.op2_vocation_backend_ready(),'enabled',(select settings#>'{op2Vocations,enabled}'='true'::jsonb from public.campaigns where id=c),'definitions',(select coalesce(settings#>'{op2Vocations,definitions}','[]'::jsonb) from public.campaigns where id=c),'gm',cris_private.op2_vocation_member(c,true));
end $$;

create or replace function cris_private.op2_save_specialized_sheet(c uuid,u uuid,expected bigint,candidate jsonb,protocol int) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.character_sheets%rowtype; result jsonb; lev int;
begin
 if auth.uid() is null or auth.uid()<>u or not cris_private.op2_vocation_member(c,false) then raise exception 'SHEET_ACCESS_DENIED'; end if;
 select * into r from public.character_sheets where user_id=u and campaign_id=c for update;
 if not found or r.revision is distinct from expected then raise exception 'SHEET_REVISION_CONFLICT'; end if;
 if not cris_private.op2_vocation_backend_ready() then raise exception 'PROTECTION_UNAVAILABLE';end if;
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

create or replace function cris_private.op2_vocation_transition(c uuid,u uuid,expected bigint,request text,resolutions jsonb,confirm boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.character_sheets%rowtype; s jsonb; v jsonb; oldv jsonb; a jsonb; decision jsonb; list jsonb:='[]'; candidates jsonb:='[]'; retired jsonb:='[]'; parentids text[]; stamp timestamptz:=clock_timestamp(); assoc text; oldassoc text; independent boolean; exclusive boolean; candidate boolean; needs boolean; definition jsonb; beforebasis jsonb; afterbasis jsonb; k text; delta int;
begin
 if not cris_private.op2_vocation_backend_ready() then raise exception 'PROTECTION_UNAVAILABLE';end if;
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
