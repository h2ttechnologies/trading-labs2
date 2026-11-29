-- One giveaway entry per email address.
-- Existing duplicates are removed first, keeping each email's earliest entry,
-- so the unique index can be created.
begin;

delete from public.giveaway_entries later
using public.giveaway_entries earlier
where lower(later.email) = lower(earlier.email)
  and (later.created_at, later.id) > (earlier.created_at, earlier.id);

create unique index if not exists giveaway_entries_email_unique
  on public.giveaway_entries (lower(email));

commit;
