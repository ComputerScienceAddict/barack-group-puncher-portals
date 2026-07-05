-- Run in Supabase SQL Editor.
-- Role lives on profiles.portal_role: set to worker or admin (lowercase) in Table Editor.

alter table public.profiles
  add column if not exists portal_role text not null default 'worker'
  check (portal_role in ('worker', 'admin'));

comment on column public.profiles.portal_role is 'Set to worker or admin (lowercase) in Supabase. Syncs to company_members.role automatically.';

-- Remove in-app switch RPC if it was created earlier.
drop function if exists public.set_portal_role(text);

-- Keep company_members.role in sync when portal_role is edited in the schema.
create or replace function public.sync_portal_role_to_membership()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' or new.portal_role is distinct from old.portal_role then
    update public.company_members
    set
      role = new.portal_role::public.company_role,
      updated_at = now()
    where user_id = new.id;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_sync_portal_role on public.profiles;
create trigger profiles_sync_portal_role
after insert or update of portal_role on public.profiles
for each row
execute function public.sync_portal_role_to_membership();

-- New sign-ups always start as worker on the profile.
create or replace function public.register_self_as_member(
  p_role public.company_role default 'worker',
  p_full_name text default null,
  p_company_id uuid default null
)
returns public.company_members
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_company_id uuid;
  v_member public.company_members%rowtype;
  v_name text;
  v_email text;
  v_portal_role text;
begin
  if v_user_id is null then
    raise exception 'You must be signed in to join the company roster.';
  end if;

  select
    email,
    coalesce(nullif(trim(p_full_name), ''), nullif(trim(full_name), '')),
    coalesce(nullif(trim(portal_role), ''), 'worker')
  into v_email, v_name, v_portal_role
  from public.profiles
  where id = v_user_id;

  if p_company_id is not null then
    v_company_id := p_company_id;
  else
    select id into v_company_id
    from public.companies
    where slug = 'barack-group'
    limit 1;
  end if;

  if v_company_id is null then
    select id into v_company_id
    from public.companies
    order by created_at asc
    limit 1;
  end if;

  if v_company_id is null then
    insert into public.companies (name, slug, created_by)
    values ('Barack Group', 'barack-group', v_user_id)
    returning id into v_company_id;
  end if;

  select * into v_member
  from public.company_members cm
  where cm.company_id = v_company_id
    and cm.user_id = v_user_id
  limit 1;

  if v_member.id is not null then
    update public.profiles
    set default_company_id = v_company_id, updated_at = now()
    where id = v_user_id and default_company_id is null;

    return v_member;
  end if;

  insert into public.company_members (
    company_id,
    user_id,
    role,
    status,
    display_name,
    legal_name,
    invited_email,
    created_by
  ) values (
    v_company_id,
    v_user_id,
    v_portal_role::public.company_role,
    'active',
    coalesce(v_name, v_email, 'Worker'),
    v_name,
    v_email,
    v_user_id
  )
  returning * into v_member;

  update public.profiles
  set
    default_company_id = v_company_id,
    portal_role = v_portal_role,
    full_name = coalesce(nullif(trim(full_name), ''), v_name),
    updated_at = now()
  where id = v_user_id;

  return v_member;
end;
$$;

grant execute on function public.register_self_as_member(public.company_role, text, uuid) to authenticated;
