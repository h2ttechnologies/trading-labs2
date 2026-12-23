-- KnightFX Trading Labs content and contact schema.
-- Apply this in the Supabase SQL editor. Admin users must be assigned
-- app_metadata.role = 'admin' through a trusted server-side process.

create extension if not exists pgcrypto;

create or replace function public.is_knightfx_admin()
returns boolean
language sql stable
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin';
$$;

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  number text not null default '00',
  title text not null,
  description text not null default '',
  level text not null default 'All levels',
  topics text[] not null default '{}',
  image_url text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  featured boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.market_posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  category text not null,
  excerpt text not null default '',
  content jsonb not null default '[]'::jsonb,
  featured_image_url text,
  author text not null default 'KnightFX Trading Labs',
  reading_time text not null default '4 min read',
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.evidence (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  category text not null,
  result_owner text not null check (result_owner in ('founder', 'student', 'community')),
  evidence_url text not null,
  verification_reference text,
  verified boolean not null default false,
  published boolean not null default false,
  featured boolean not null default false,
  achieved_at date,
  created_at timestamptz not null default now()
);

create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('prop_firm', 'broker')),
  description text not null default '',
  logo_url text,
  affiliate_code text,
  discount text,
  affiliate_url text,
  status text not null default 'draft' check (status in ('draft', 'active', 'paused')),
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  public boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create table if not exists public.giveaway_entries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  email text not null check (char_length(email) between 5 and 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
  phone text not null check (phone ~ '^[+]?[0-9 ()-]{7,24}$' and char_length(regexp_replace(phone, '[^0-9]', '', 'g')) between 7 and 15),
  country_code text not null check (left(country_code, 1) = '+' and char_length(country_code) between 2 and 4 and substr(country_code, 2) ~ '^[0-9]+$'),
  country_iso text not null check (country_iso ~ '^[A-Z]{2}$'),
  instagram_handle text not null check (instagram_handle ~ '^[A-Za-z0-9._]{1,30}$'),
  consent_given boolean not null check (consent_given),
  created_at timestamptz not null default now()
);

alter table public.courses enable row level security;
alter table public.market_posts enable row level security;
alter table public.evidence enable row level security;
alter table public.partners enable row level security;
alter table public.site_settings enable row level security;
alter table public.contact_submissions enable row level security;
alter table public.giveaway_entries enable row level security;

drop policy if exists "Public reads published courses" on public.courses;
create policy "Public reads published courses" on public.courses for select using (status = 'published');
drop policy if exists "Admins manage courses" on public.courses;
create policy "Admins manage courses" on public.courses for all using (public.is_knightfx_admin()) with check (public.is_knightfx_admin());

drop policy if exists "Public reads published market posts" on public.market_posts;
create policy "Public reads published market posts" on public.market_posts for select using (status = 'published');
drop policy if exists "Admins manage market posts" on public.market_posts;
create policy "Admins manage market posts" on public.market_posts for all using (public.is_knightfx_admin()) with check (public.is_knightfx_admin());

drop policy if exists "Public reads verified published evidence" on public.evidence;
create policy "Public reads verified published evidence" on public.evidence for select using (published and verified);
drop policy if exists "Admins manage evidence" on public.evidence;
create policy "Admins manage evidence" on public.evidence for all using (public.is_knightfx_admin()) with check (public.is_knightfx_admin());

drop policy if exists "Public reads active partners" on public.partners;
create policy "Public reads active partners" on public.partners for select using (status = 'active');
drop policy if exists "Admins manage partners" on public.partners;
create policy "Admins manage partners" on public.partners for all using (public.is_knightfx_admin()) with check (public.is_knightfx_admin());

drop policy if exists "Public reads public settings" on public.site_settings;
create policy "Public reads public settings" on public.site_settings for select using (public);
drop policy if exists "Admins manage site settings" on public.site_settings;
create policy "Admins manage site settings" on public.site_settings for all using (public.is_knightfx_admin()) with check (public.is_knightfx_admin());

drop policy if exists "Admins read contact submissions" on public.contact_submissions;
create policy "Admins read contact submissions" on public.contact_submissions for select using (public.is_knightfx_admin());
drop policy if exists "Admins update contact submissions" on public.contact_submissions;
create policy "Admins update contact submissions" on public.contact_submissions for update using (public.is_knightfx_admin()) with check (public.is_knightfx_admin());

-- Visitors can submit an entry but cannot read, update or delete any entry.
-- Administrators can read entries through the protected content workspace.
revoke all on public.giveaway_entries from anon, authenticated;
grant insert on public.giveaway_entries to anon, authenticated;
grant select on public.giveaway_entries to authenticated;
revoke update, delete on public.giveaway_entries from anon, authenticated;
drop policy if exists "Public submits giveaway entries" on public.giveaway_entries;
create policy "Public submits giveaway entries" on public.giveaway_entries for insert to anon, authenticated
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
  );
drop policy if exists "Admins read giveaway entries" on public.giveaway_entries;
create policy "Admins read giveaway entries" on public.giveaway_entries for select to authenticated using (public.is_knightfx_admin());

insert into storage.buckets (id, name, public)
values ('site-assets', 'site-assets', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Public reads KnightFX site assets" on storage.objects;
create policy "Public reads KnightFX site assets" on storage.objects for select using (bucket_id = 'site-assets');
drop policy if exists "Admins upload KnightFX site assets" on storage.objects;
create policy "Admins upload KnightFX site assets" on storage.objects for insert with check (bucket_id = 'site-assets' and public.is_knightfx_admin());
drop policy if exists "Admins update KnightFX site assets" on storage.objects;
create policy "Admins update KnightFX site assets" on storage.objects for update using (bucket_id = 'site-assets' and public.is_knightfx_admin()) with check (bucket_id = 'site-assets' and public.is_knightfx_admin());
drop policy if exists "Admins delete KnightFX site assets" on storage.objects;
create policy "Admins delete KnightFX site assets" on storage.objects for delete using (bucket_id = 'site-assets' and public.is_knightfx_admin());

-- Giveaways, winners and one entry per person per giveaway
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
