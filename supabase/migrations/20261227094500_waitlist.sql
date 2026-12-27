-- The waitlist. The website can only add people through join_waitlist(); nobody can read or change entries with the public key.
create table public.waitlist (
  id bigint generated always as identity primary key,
  joined_at timestamptz not null default now(),
  email text not null check (char_length(email) <= 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'),
  from_lang text not null check (char_length(from_lang) between 1 and 40),
  into_lang text not null check (char_length(into_lang) between 1 and 40),
  owns_video boolean not null,
  wants text not null default '' check (char_length(wants) <= 300)
);
create unique index waitlist_one_per_email on public.waitlist (lower(email));

alter table public.waitlist enable row level security;
revoke all on public.waitlist from anon, authenticated;

-- Runs as its owner so that visitors need no rights on the table.
-- It answers the same way for a new and an existing email, so it can't be used to find out who joined.
create function public.join_waitlist(email text, from_lang text, into_lang text, owns_video boolean, wants text default '')
returns void language sql security definer set search_path = '' as $$
  insert into public.waitlist (email, from_lang, into_lang, owns_video, wants)
  values (trim($1), $2, $3, $4, coalesce($5, ''))
  on conflict do nothing;
$$;
revoke execute on function public.join_waitlist from public, anon, authenticated;
grant execute on function public.join_waitlist to anon;
