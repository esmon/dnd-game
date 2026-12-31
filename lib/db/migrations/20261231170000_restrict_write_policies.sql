-- Remove policies that were meant for the service role but, having no
-- TO clause, applied to every role. The service role bypasses RLS, so
-- it needs no policies of its own.
--
-- Deploy the change that moves the character API reads to
-- supabaseAdmin BEFORE applying this. With no select policy left on
-- characters, reads through the publishable key return no rows.
--
-- Member-only select policies on the campaign tables are unchanged.

begin;

alter table public.characters enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_players enable row level security;
alter table public.campaign_actions enable row level security;

drop policy if exists "Allow public read access" on public.characters;
drop policy if exists "Allow service role insert" on public.characters;
drop policy if exists "Allow service role update" on public.characters;
drop policy if exists "Allow service role delete" on public.characters;

drop policy if exists "Allow service role insert campaigns" on public.campaigns;
drop policy if exists "Allow service role update campaigns" on public.campaigns;
drop policy if exists "Allow service role delete campaigns" on public.campaigns;

drop policy if exists "Allow service role insert campaign_players" on public.campaign_players;
drop policy if exists "Allow service role update campaign_players" on public.campaign_players;
drop policy if exists "Allow service role delete campaign_players" on public.campaign_players;

drop policy if exists "Allow service role insert campaign_actions" on public.campaign_actions;
drop policy if exists "Allow service role update campaign_actions" on public.campaign_actions;
drop policy if exists "Allow service role delete campaign_actions" on public.campaign_actions;

commit;
