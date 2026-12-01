-- MANUAL ISOLATED FIXTURE ONLY. The two image objects must already exist in TEST Storage.
-- Set in the isolated SQL editor:
-- set cris_release.project_ref = '<ISOLATED_PROJECT_REF>';
-- set cris_release.campaign = '<TEST_CAMPAIGN_UUID>';
-- set cris_release.private_path = '<TEST_CAMPAIGN_UUID>/director-private/<OWNER_TEST_UUID>/<EXISTING_TEST_MEDIA_ID>';
-- set cris_release.public_path = '<TEST_CAMPAIGN_UUID>/<EXISTING_COMMON_TEST_IMAGE_PATH>';
begin;
do $$ begin
 if coalesce(current_setting('cris_release.project_ref',true),'') in ('','zumrguvsihtuahunxuyq') then
  raise exception 'Explicit isolated project required; production prohibited';
 end if;
 if split_part(current_setting('cris_release.private_path'),'/',1)<>current_setting('cris_release.campaign')
 or split_part(current_setting('cris_release.private_path'),'/',2)<>'director-private'
 or split_part(current_setting('cris_release.public_path'),'/',1)<>current_setting('cris_release.campaign')
 or split_part(current_setting('cris_release.public_path'),'/',2)='director-private' then
  raise exception 'Existing private and ordinary TEST object paths are required';
 end if;
end $$;
select set_config('cris_release.board',gen_random_uuid()::text,true);
insert into public.investigation_boards(id,campaign_id,title,payload) values
 (current_setting('cris_release.board')::uuid,current_setting('cris_release.campaign')::uuid,'Release policy control (fictício)',
 jsonb_build_object('state',jsonb_build_object('items','[]'::jsonb,'pins','[]'::jsonb,'strings','[]'::jsonb),
 'imgs',jsonb_build_object('private-probe',jsonb_build_object('bucket','cris-images','path',current_setting('cris_release.private_path')),
 'common-probe',jsonb_build_object('bucket','cris-images','path',current_setting('cris_release.public_path')))));
insert into public.investigation_board_publications(id,campaign_id,title,description,payload,revision)
 select id,campaign_id,title,description,payload,revision from public.investigation_boards
 where id=current_setting('cris_release.board')::uuid;
select current_setting('cris_release.board') as test_publication_id;
commit;
-- Read this publication as J through REST, then request each object with J's JWT.
-- PASS: ordinary published image succeeds, director-private image remains denied.
-- No DELETE and no production data is included.
