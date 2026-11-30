-- HUB-UX-01: additive, review and apply in an isolated Supabase project first.
-- No subscriptions, campaign data or existing preferences are removed.
create table public.cris_push_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 deferred_until timestamptz,
 last_shown_at timestamptz,
 completed_at timestamptz,
 suppress_invites boolean not null default false,
 updated_at timestamptz not null default now()
);
alter table public.cris_push_preferences enable row level security;
revoke all on public.cris_push_preferences from public,anon,authenticated;
-- Writes use the existing authenticated Edge Function with server timestamps.
grant select on public.cris_push_preferences to authenticated;
grant all on public.cris_push_preferences to service_role;
create policy push_preferences_read_own on public.cris_push_preferences
 for select to authenticated using(user_id=(select auth.uid()));
