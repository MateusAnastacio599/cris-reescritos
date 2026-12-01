-- MANUAL, ISOLATED PROJECT ONLY. No auth.users insertion and no deletion/upsert.
-- First create three CONFIRMED Auth test users with passwords in the isolated Dashboard.
-- In that SQL editor, set the four settings below with real TEST values, then run this file:
-- set cris_release.project_ref = '<ISOLATED_PROJECT_REF>';
-- set cris_release.owner = '<OWNER_TEST_UUID>';
-- set cris_release.other_gm = '<OTHER_GM_TEST_UUID>';
-- set cris_release.player = '<PLAYER_TEST_UUID>';
-- This guard is an accidental-use safeguard, NOT independent proof of the project identity.
-- Confirm the Dashboard project ref before running. Never use production users.
begin;
do $$ begin
 if coalesce(current_setting('cris_release.project_ref',true),'') in ('','zumrguvsihtuahunxuyq') then
  raise exception 'An explicit isolated project is required; production is prohibited';
 end if;
 if (select count(distinct value) from unnest(array[
  current_setting('cris_release.owner'),current_setting('cris_release.other_gm'),current_setting('cris_release.player')]) value)<>3 then
  raise exception 'Three independent Auth test identities are required';
 end if;
end $$;
select set_config('cris_release.campaign',gen_random_uuid()::text,true),
 set_config('cris_release.workspace',gen_random_uuid()::text,true);
insert into public.director_accounts(user_id,username,is_operator) values
 (current_setting('cris_release.owner')::uuid,'release_owner',true),
 (current_setting('cris_release.other_gm')::uuid,'release_other_gm',true),
 (current_setting('cris_release.player')::uuid,'release_player',false);
insert into public.agent_profiles(user_id,display_name) values
 (current_setting('cris_release.owner')::uuid,'Mestre fictício A'),
 (current_setting('cris_release.other_gm')::uuid,'Mestre fictício O'),
 (current_setting('cris_release.player')::uuid,'Jogador fictício J');
insert into public.campaigns(id,owner_id,title) values
 (current_setting('cris_release.campaign')::uuid,current_setting('cris_release.owner')::uuid,'SESSION RELEASE · dados fictícios');
insert into public.campaign_members(campaign_id,user_id,role) values
 (current_setting('cris_release.campaign')::uuid,current_setting('cris_release.other_gm')::uuid,'gm'),
 (current_setting('cris_release.campaign')::uuid,current_setting('cris_release.player')::uuid,'player');
insert into public.director_workspaces(id,owner_id,campaign_id,payload,media) values
 (current_setting('cris_release.workspace')::uuid,current_setting('cris_release.owner')::uuid,
 current_setting('cris_release.campaign')::uuid,
 jsonb_build_object('schemaVersion',3,'campaigns',jsonb_build_array(jsonb_build_object(
  'id',current_setting('cris_release.campaign'),'title','SESSION RELEASE · dados fictícios','description','Somente homologação',
  'pages',jsonb_build_array(jsonb_build_object('id','release-page','title','Página de teste','folder','Teste','tags','[]'::jsonb,
   'scenes',jsonb_build_array(jsonb_build_object('id','release-scene','title','Cena de teste','label','Teste',
   'markdown','Somente dados fictícios.','layers','[]'::jsonb,'triggers','[]'::jsonb,'timeline','[]'::jsonb,'cues','[]'::jsonb,'textHistory','[]'::jsonb)))))),
  'audioAssets','[]'::jsonb,'playlists','[]'::jsonb,'ambiences','[]'::jsonb,
  'ui',jsonb_build_object('campaignId',current_setting('cris_release.campaign'),'pageId','release-page','sceneId','release-scene','view','document','sessionMode',false)),
 '{}'::jsonb);
select current_setting('cris_release.campaign') as test_campaign_id,
 current_setting('cris_release.workspace') as test_workspace_id;
commit;
-- Record the two IDs. Re-running is intentionally rejected by unique usernames.
-- Do not run username-accounts.sql adoption DML against an existing multi-user project.
-- Do not clean up by copying any DELETE statement into production.
