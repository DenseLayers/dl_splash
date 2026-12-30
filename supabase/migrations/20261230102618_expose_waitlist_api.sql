begin;

-- Keep the main application's public schema off the Data API.
create schema waitlist_api;
revoke all on schema waitlist_api from public, anon, authenticated;
grant usage on schema waitlist_api to service_role;

-- Invoker wrappers preserve the existing service-only RPCs and their credential checks.
create function waitlist_api.create_reviewer_waitlist_signup(
  p_signup_id uuid, p_token_hash text, p_name text, p_email text, p_review_method text
) returns boolean
language plpgsql security invoker set search_path = ''
as $$
begin
  return public.create_reviewer_waitlist_signup(p_signup_id, p_token_hash, p_name, p_email, p_review_method);
end;
$$;

create function waitlist_api.save_reviewer_waitlist_interests(
  p_signup_id uuid, p_token_hash text, p_revision bigint,
  p_category_ids text[], p_field_ids text[], p_other_interests text
) returns bigint
language plpgsql security invoker set search_path = ''
as $$
begin
  return public.save_reviewer_waitlist_interests(p_signup_id, p_token_hash, p_revision, p_category_ids, p_field_ids, p_other_interests);
end;
$$;

create function waitlist_api.prepare_waitlist_verification(
  p_signup_id uuid, p_token_hash text, p_verification_token_hash text, p_resend boolean default false
) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
begin
  return public.prepare_waitlist_verification(p_signup_id, p_token_hash, p_verification_token_hash, p_resend);
end;
$$;

create function waitlist_api.mark_waitlist_verification_sent(
  p_signup_id uuid, p_verification_token_hash text
) returns boolean
language plpgsql security invoker set search_path = ''
as $$
begin
  return public.mark_waitlist_verification_sent(p_signup_id, p_verification_token_hash);
end;
$$;

create function waitlist_api.verify_waitlist_email(
  p_signup_id uuid, p_verification_token_hash text
) returns boolean
language plpgsql security invoker set search_path = ''
as $$
begin
  return public.verify_waitlist_email(p_signup_id, p_verification_token_hash);
end;
$$;

revoke all on all functions in schema waitlist_api from public, anon, authenticated;
grant execute on function waitlist_api.create_reviewer_waitlist_signup(uuid, text, text, text, text) to service_role;
grant execute on function waitlist_api.save_reviewer_waitlist_interests(uuid, text, bigint, text[], text[], text) to service_role;
grant execute on function waitlist_api.prepare_waitlist_verification(uuid, text, text, boolean) to service_role;
grant execute on function waitlist_api.mark_waitlist_verification_sent(uuid, text) to service_role;
grant execute on function waitlist_api.verify_waitlist_email(uuid, text) to service_role;

alter role authenticator set pgrst.db_schemas = 'waitlist_api';
notify pgrst, 'reload config';
notify pgrst, 'reload schema';

commit;
