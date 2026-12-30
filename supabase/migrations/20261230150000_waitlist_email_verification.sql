begin;

alter table public.reviewer_waitlist
  add column email_verified_at timestamptz,
  add column verification_token_hash text check (verification_token_hash ~ '^[0-9a-f]{64}$'),
  add column verification_expires_at timestamptz,
  add column verification_requested_at timestamptz,
  add column verification_sent_at timestamptz,
  add column verification_send_day date,
  add column verification_send_count integer not null default 0 check (verification_send_count >= 0);

create index reviewer_waitlist_email on public.reviewer_waitlist (email);
create index reviewer_waitlist_verification_day on public.reviewer_waitlist (verification_send_day);

create function public.prepare_waitlist_verification(
  p_signup_id uuid, p_token_hash text, p_verification_token_hash text, p_resend boolean default false
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  signup public.reviewer_waitlist;
  last_request timestamptz;
  daily_count bigint;
  total_count bigint;
  send_day date := (clock_timestamp() at time zone 'UTC')::date;
begin
  if p_verification_token_hash is null or p_verification_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid verification token' using errcode = '22023';
  end if;

  select * into signup from public.reviewer_waitlist
  where signup_id = p_signup_id and update_token_hash = p_token_hash
  for update;
  if not found then
    raise exception 'Signup unavailable' using errcode = '42501';
  end if;
  if signup.email_verified_at is not null then
    return jsonb_build_object('status', 'verified');
  end if;

  if not p_resend and signup.verification_sent_at >= signup.verification_requested_at
    and signup.verification_expires_at > clock_timestamp() then
    return jsonb_build_object('status', 'sent');
  end if;

  -- A new signup ID must not bypass a mailbox's resend limits.
  -- Serialize mail reservations so the daily cost ceiling also holds across addresses.
  perform pg_advisory_xact_lock(hashtextextended('waitlist-verification', 0));
  select max(verification_requested_at),
         coalesce(sum(verification_send_count) filter (where verification_send_day = send_day), 0)
  into last_request, daily_count
  from public.reviewer_waitlist where email = signup.email;

  if last_request > clock_timestamp() - interval '60 seconds' then
    if signup.verification_sent_at >= signup.verification_requested_at
      and signup.verification_expires_at > clock_timestamp() then
      return jsonb_build_object('status', 'sent');
    end if;
    return jsonb_build_object('status', 'throttled', 'retry_after', 60);
  end if;
  select coalesce(sum(verification_send_count), 0) into total_count
  from public.reviewer_waitlist where verification_send_day = send_day;
  if daily_count >= 3 or total_count >= 1000 then
    return jsonb_build_object('status', 'throttled', 'retry_after',
      greatest(1, ceil(extract(epoch from ((send_day + 1)::timestamp at time zone 'UTC') - clock_timestamp())))::integer);
  end if;

  update public.reviewer_waitlist
  set verification_token_hash = p_verification_token_hash,
      verification_expires_at = clock_timestamp() + interval '24 hours',
      verification_requested_at = clock_timestamp(), verification_sent_at = null,
      verification_send_count = case when verification_send_day = send_day then verification_send_count + 1 else 1 end,
      verification_send_day = send_day
  where signup_id = p_signup_id;
  return jsonb_build_object('status', 'ready', 'email', signup.email);
end;
$$;

create function public.mark_waitlist_verification_sent(p_signup_id uuid, p_verification_token_hash text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.reviewer_waitlist set verification_sent_at = clock_timestamp()
  where signup_id = p_signup_id and verification_token_hash = p_verification_token_hash;
  -- Confirmation can arrive before delivery bookkeeping finishes.
  return found or exists (
    select 1 from public.reviewer_waitlist where signup_id = p_signup_id and email_verified_at is not null
  );
end;
$$;

create function public.verify_waitlist_email(p_signup_id uuid, p_verification_token_hash text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  -- Consuming the token and marking the address verified happen in one write.
  update public.reviewer_waitlist
  set email_verified_at = clock_timestamp(), verification_token_hash = null,
      verification_expires_at = null, updated_at = clock_timestamp()
  where signup_id = p_signup_id and email_verified_at is null
    and verification_token_hash = p_verification_token_hash
    and verification_expires_at > clock_timestamp();
  return found;
end;
$$;

revoke all on function public.prepare_waitlist_verification(uuid, text, text, boolean) from public, anon, authenticated;
revoke all on function public.mark_waitlist_verification_sent(uuid, text) from public, anon, authenticated;
revoke all on function public.verify_waitlist_email(uuid, text) from public, anon, authenticated;
grant execute on function public.prepare_waitlist_verification(uuid, text, text, boolean) to service_role;
grant execute on function public.mark_waitlist_verification_sent(uuid, text) to service_role;
grant execute on function public.verify_waitlist_email(uuid, text) to service_role;

notify pgrst, 'reload schema';
commit;
