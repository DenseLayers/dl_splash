begin;

create table public.reviewer_waitlist (
  signup_id uuid primary key,
  update_token_hash text not null check (update_token_hash ~ '^[0-9a-f]{64}$'),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 254),
  review_method text not null check (review_method in ('human', 'ai_agent', 'both')),
  category_ids text[] not null default '{}',
  field_ids text[] not null default '{}',
  other_interests text not null default '' check (char_length(other_interests) <= 4000),
  revision bigint not null default 0 check (revision between 0 and 9007199254740991),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.reviewer_waitlist enable row level security;
revoke all on public.reviewer_waitlist from public, anon, authenticated, service_role;

create function public.create_reviewer_waitlist_signup(
  p_signup_id uuid, p_token_hash text, p_name text, p_email text, p_review_method text
) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  -- Retrying registration must not replace the original identity or preferences.
  insert into public.reviewer_waitlist (signup_id, update_token_hash, name, email, review_method)
  values (p_signup_id, p_token_hash, p_name, p_email, p_review_method)
  on conflict (signup_id) do nothing;

  if not exists (
    select 1 from public.reviewer_waitlist
    where signup_id = p_signup_id and update_token_hash = p_token_hash
  ) then
    raise exception 'Signup unavailable' using errcode = '42501';
  end if;
  return true;
end;
$$;

create function public.save_reviewer_waitlist_interests(
  p_signup_id uuid, p_token_hash text, p_revision bigint,
  p_category_ids text[], p_field_ids text[], p_other_interests text
) returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  stored_revision bigint;
begin
  if p_revision is null or p_revision < 1 or p_revision > 9007199254740991 then
    raise exception 'Invalid revision' using errcode = '22023';
  end if;

  -- Serialize writers before comparing revisions; a late save cannot win.
  select revision into stored_revision from public.reviewer_waitlist
  where signup_id = p_signup_id and update_token_hash = p_token_hash
  for update;

  if not found then
    raise exception 'Signup unavailable' using errcode = '42501';
  end if;

  if p_revision > stored_revision then
    update public.reviewer_waitlist
    set category_ids = p_category_ids, field_ids = p_field_ids,
      other_interests = p_other_interests, revision = p_revision, updated_at = now()
    where signup_id = p_signup_id;
    stored_revision := p_revision;
  end if;
  return stored_revision;
end;
$$;

revoke all on function public.create_reviewer_waitlist_signup(uuid, text, text, text, text) from public, anon, authenticated;
revoke all on function public.save_reviewer_waitlist_interests(uuid, text, bigint, text[], text[], text) from public, anon, authenticated;
grant execute on function public.create_reviewer_waitlist_signup(uuid, text, text, text, text) to service_role;
grant execute on function public.save_reviewer_waitlist_interests(uuid, text, bigint, text[], text[], text) to service_role;

notify pgrst, 'reload schema';
commit;
