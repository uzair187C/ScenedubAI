-- Enquiries and suggestions from the "Work with us" form. The website can only add them through send_enquiry(); nobody can read or change them with the public key.
create table public.enquiries (
  id bigint generated always as identity primary key,
  sent_at timestamptz not null default now(),
  kind text not null check (kind in ('collaboration', 'project', 'business', 'suggestion')),
  name text not null check (char_length(name) <= 100),
  email text not null check (char_length(email) <= 254 and (email = '' or email ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$')),
  organisation text not null default '' check (char_length(organisation) <= 120),
  message text not null check (char_length(message) between 1 and 2000),
  -- Only a suggestion may come without a name or an email.
  check (kind = 'suggestion' or (name <> '' and email <> ''))
);

alter table public.enquiries enable row level security;
revoke all on public.enquiries from anon, authenticated;

-- Runs as its owner so that visitors need no rights on the table.
create function public.send_enquiry(kind text, message text, name text default '', email text default '', organisation text default '')
returns void language sql security definer set search_path = '' as $$
  insert into public.enquiries (kind, message, name, email, organisation)
  values ($1, trim($2), trim(coalesce($3, '')), trim(coalesce($4, '')), trim(coalesce($5, '')));
$$;
revoke execute on function public.send_enquiry from public, anon, authenticated;
grant execute on function public.send_enquiry to anon;
