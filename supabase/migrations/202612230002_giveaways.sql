-- Giveaways (open, upcoming, past with winners) and one entry per person per giveaway.
-- Supabase dashboard > SQL Editor > New query > paste all of this > Run.
-- Safe to run again. It does not delete or change any existing entry.
begin;

create or replace function public.is_knightfx_admin()
returns boolean
language sql stable
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin';
$$;

create table if not exists public.giveaways (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$' and slug <> 'community'),
  title text not null,
  sponsor text not null default '',
  prize text not null default '',
  description text not null default '',
  logo_url text,
  status text not null default 'draft' check (status in ('draft', 'upcoming', 'live', 'ended')),
  starts_at timestamptz,
  ends_at timestamptz,
  -- Shown publicly: [{"name": "Asha R.", "prize": "$5K account"}]
  winners jsonb not null default '[]'::jsonb check (jsonb_typeof(winners) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.giveaways enable row level security;
revoke all on public.giveaways from anon, authenticated;
grant select on public.giveaways to anon, authenticated;
grant insert, update, delete on public.giveaways to authenticated;
drop policy if exists "Public reads giveaways" on public.giveaways;
create policy "Public reads giveaways" on public.giveaways for select using (status <> 'draft');
drop policy if exists "Admins manage giveaways" on public.giveaways;
create policy "Admins manage giveaways" on public.giveaways for all to authenticated
  using (public.is_knightfx_admin()) with check (public.is_knightfx_admin());

insert into public.giveaways (slug, title, sponsor, prize, description, logo_url, status)
values ('fundingpips', 'FundingPips giveaway', 'FundingPips', '3 × $5K Pro accounts', 'A chance to win with FundingPips and KnightFX. One entry per person.', '/partners/fundingpips.webp', 'upcoming'),
  ('legion-funding', 'Legion Funding giveaway', 'Legion Funding', '5 × $2.5K 2-Step accounts', 'A chance to win with Legion Funding and KnightFX. One entry per person.', '/partners/legion-funding-banner.webp', 'upcoming'),
  ('slf', 'Sure Leverage Funding giveaway', 'Sure Leverage Funding', '5 × $5K 2-Step accounts', 'A chance to win with Sure Leverage Funding and KnightFX. One entry per person.', '/partners/sure-leverage-funding.webp', 'upcoming')
on conflict (slug) do nothing;

insert into public.giveaways (slug, title, sponsor, prize, logo_url, status, winners)
values ('fundedsquad', 'FundedSquad giveaway', 'FundedSquad', '3 × $5K 2-Step accounts', '/partners/fundedsquad-banner.webp', 'ended',
  '[{"name": "@poovedii"}, {"name": "@it_me_shinchan_19"}, {"name": "@_elbin___"}]')
on conflict (slug) do nothing;

-- Entries collected before this change stay under 'community'.
alter table public.giveaway_entries add column if not exists giveaway_slug text not null default 'community';

-- The older one-email-ever index would stop people entering a second giveaway.
drop index if exists public.giveaway_entries_email_unique;
create unique index if not exists giveaway_entries_one_email on public.giveaway_entries (giveaway_slug, lower(email)) where giveaway_slug <> 'community';
create unique index if not exists giveaway_entries_one_phone on public.giveaway_entries (giveaway_slug, phone) where giveaway_slug <> 'community';
create unique index if not exists giveaway_entries_one_instagram on public.giveaway_entries (giveaway_slug, lower(instagram_handle)) where giveaway_slug <> 'community';

-- Entries are only accepted while their giveaway is open. 'community' stays
-- allowed so the version of the site that is live today keeps working.
drop policy if exists "Public submits giveaway entries" on public.giveaway_entries;
create policy "Public submits giveaway entries"
  on public.giveaway_entries for insert to anon, authenticated
  with check (
    consent_given
    and char_length(name) between 2 and 80
    and char_length(email) between 5 and 254
    and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
    and left(country_code, 1) = '+'
    and char_length(country_code) between 2 and 4
    and substr(country_code, 2) ~ '^[0-9]+$'
    and phone ~ '^[+][0-9]{7,15}$'
    and left(phone, char_length(country_code)) = country_code
    and country_iso ~ '^[A-Z]{2}$'
    and instagram_handle ~ '^[A-Za-z0-9._]{1,30}$'
    and (
      giveaway_slug = 'community'
      or exists (
        select 1 from public.giveaways g
        where g.slug = giveaway_slug and g.status = 'live' and (g.ends_at is null or g.ends_at > now())
      )
    )
  );

commit;
