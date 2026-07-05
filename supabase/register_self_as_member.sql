-- Run in Supabase SQL Editor after the main schema.
-- Lets new sign-ups auto-join the company as worker (or admin if selected).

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
  v_role public.company_role;
  v_name text;
  v_email text;
begin
  if v_user_id is null then
    raise exception 'You must be signed in to join the company roster.';
  end if;

  v_role := case
    when p_role in ('worker', 'admin', 'manager') then p_role
    else 'worker'::public.company_role
  end;

  select email, coalesce(nullif(trim(p_full_name), ''), nullif(trim(full_name), ''))
  into v_email, v_name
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
    v_role,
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
    full_name = coalesce(nullif(trim(full_name), ''), v_name),
    updated_at = now()
  where id = v_user_id;

  return v_member;
end;
$$;

grant execute on function public.register_self_as_member(public.company_role, text, uuid) to authenticated;
