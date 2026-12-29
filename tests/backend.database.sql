-- Run only against a disposable database with the migration already applied:
-- psql "$WAITLIST_TEST_DATABASE_URL" -X -v ON_ERROR_STOP=1 -f tests/backend.database.sql
-- Use a database administrator connection able to SET ROLE. All writes roll back.
\set ON_ERROR_STOP on
begin;

do $$
declare
  role_name text;
  create_signature text := 'public.create_reviewer_waitlist_signup(uuid,text,text,text,text)';
  save_signature text := 'public.save_reviewer_waitlist_interests(uuid,text,bigint,text[],text[],text)';
begin
  if not (select relrowsecurity from pg_class where oid = 'public.reviewer_waitlist'::regclass) then
    raise exception 'Expected reviewer_waitlist RLS enabled';
  end if;
  foreach role_name in array array['anon', 'authenticated', 'service_role'] loop
    if has_table_privilege(role_name, 'public.reviewer_waitlist', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') then
      raise exception 'Unexpected direct table privilege for %', role_name;
    end if;
    if has_function_privilege(role_name, create_signature, 'EXECUTE') <> (role_name = 'service_role')
      or has_function_privilege(role_name, save_signature, 'EXECUTE') <> (role_name = 'service_role') then
      raise exception 'Unexpected RPC privilege for %', role_name;
    end if;
  end loop;
end;
$$;

-- Exercise the denied paths under the actual browser roles, not only ACL metadata.
set local role anon;
do $$
begin
  begin
    perform 1 from public.reviewer_waitlist;
    raise exception 'Anonymous table read unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.create_reviewer_waitlist_signup(gen_random_uuid(), repeat('a',64), 'Test', 'test@example.invalid', 'both');
    raise exception 'Anonymous create RPC unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.save_reviewer_waitlist_interests(gen_random_uuid(), repeat('a',64), 1, '{}', '{}', '');
    raise exception 'Anonymous save RPC unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;

set local role authenticated;
do $$
begin
  begin
    perform 1 from public.reviewer_waitlist;
    raise exception 'Authenticated table read unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.create_reviewer_waitlist_signup(gen_random_uuid(), repeat('a',64), 'Test', 'test@example.invalid', 'both');
    raise exception 'Authenticated create RPC unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.save_reviewer_waitlist_interests(gen_random_uuid(), repeat('a',64), 1, '{}', '{}', '');
    raise exception 'Authenticated save RPC unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;

do $$
declare
  signup uuid := gen_random_uuid();
  second_signup uuid := gen_random_uuid();
  original public.reviewer_waitlist;
  current_row public.reviewer_waitlist;
  stored_revision bigint;
begin
  set local role service_role;
  if public.create_reviewer_waitlist_signup(signup, repeat('a',64), 'Original', 'test@example.invalid', 'both') is distinct from true then
    raise exception 'Create RPC did not acknowledge signup';
  end if;
  if public.create_reviewer_waitlist_signup(second_signup, repeat('b',64), 'Second', 'test@example.invalid', 'human') is distinct from true then
    raise exception 'Duplicate email across sessions was rejected';
  end if;
  reset role;
  select * into strict original from public.reviewer_waitlist where signup_id = signup;
  if original.revision <> 0 or original.name <> 'Original' or original.field_ids <> '{}'::text[] then
    raise exception 'Initial signup state is incorrect';
  end if;

  set local role service_role;
  perform public.create_reviewer_waitlist_signup(signup, repeat('a',64), 'Changed', 'changed@example.invalid', 'ai_agent');
  reset role;
  select * into strict current_row from public.reviewer_waitlist where signup_id = signup;
  if current_row is distinct from original then
    raise exception 'Idempotent create overwrote initial signup data';
  end if;

  set local role service_role;
  stored_revision := public.save_reviewer_waitlist_interests(signup, repeat('a',64), 3, array['health-nutrition-food'], array['oncology'], 'Latest');
  if stored_revision <> 3 then raise exception 'Latest save was not acknowledged'; end if;
  reset role;
  select * into strict original from public.reviewer_waitlist where signup_id = signup;

  set local role service_role;
  stored_revision := public.save_reviewer_waitlist_interests(signup, repeat('a',64), 1, '{}', '{}', 'Stale');
  if stored_revision <> 3 then raise exception 'Stale save did not return stored revision'; end if;
  stored_revision := public.save_reviewer_waitlist_interests(signup, repeat('a',64), 3, '{}', '{}', 'Equal');
  if stored_revision <> 3 then raise exception 'Equal save did not return stored revision'; end if;
  perform public.create_reviewer_waitlist_signup(signup, repeat('a',64), 'Changed', 'changed@example.invalid', 'ai_agent');
  reset role;
  select * into strict current_row from public.reviewer_waitlist where signup_id = signup;
  if current_row is distinct from original then
    raise exception 'Stale/equal save or create retry replaced newer state';
  end if;

  set local role service_role;
  begin
    perform public.create_reviewer_waitlist_signup(signup, repeat('b',64), 'Wrong', 'wrong@example.invalid', 'human');
    raise exception 'Wrong-token create was accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.save_reviewer_waitlist_interests(signup, repeat('b',64), 9, '{}', '{}', 'Wrong');
    raise exception 'Wrong-token save was accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.save_reviewer_waitlist_interests(gen_random_uuid(), repeat('a',64), 9, '{}', '{}', 'Missing');
    raise exception 'Missing-signup save was accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.save_reviewer_waitlist_interests(signup, repeat('a',64), 0, '{}', '{}', 'Invalid');
    raise exception 'Invalid revision was accepted';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform 1 from public.reviewer_waitlist;
    raise exception 'Service-role direct table read unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
  reset role;
  select * into strict current_row from public.reviewer_waitlist where signup_id = signup;
  if current_row is distinct from original then
    raise exception 'Rejected request mutated signup';
  end if;
  if not exists (select 1 from public.reviewer_waitlist where signup_id = second_signup and revision = 0 and name = 'Second') then
    raise exception 'Other signup changed';
  end if;

  set local role service_role;
  stored_revision := public.save_reviewer_waitlist_interests(signup, repeat('a',64), 4, '{}', '{}', '');
  if stored_revision <> 4 then raise exception 'Newer clear was not acknowledged'; end if;
  reset role;
  select * into strict current_row from public.reviewer_waitlist where signup_id = signup;
  if current_row.revision <> 4 or current_row.category_ids <> '{}'::text[] or current_row.field_ids <> '{}'::text[] or current_row.other_interests <> '' then
    raise exception 'Newer revision did not clear optional interests';
  end if;
end;
$$;

rollback;
\echo 'Reviewer waitlist SQL contract passed; test rows rolled back.'
