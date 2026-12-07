-- Persist the operating model chosen during account onboarding.
-- This profile is organization-scoped so it follows the company across devices and members.
alter table public.organizations
  add column if not exists business_type text not null default 'other';

alter table public.organizations
  drop constraint if exists organizations_business_type_check;
alter table public.organizations
  add constraint organizations_business_type_check
  check (business_type in (
    'services','professional_services','technology_software','retail','ecommerce',
    'wholesale_distribution','manufacturing','hospitality','construction','healthcare_wellness','other'
  ));

-- Replace the original two-argument RPC: organization creation now requires
-- an explicit business type and never trusts arbitrary client-supplied SQL.
drop function if exists public.create_organization(text, text);

create or replace function public.create_organization(
  _name text,
  _slug text,
  _business_type text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if length(trim(coalesce(_name,''))) < 2 or length(trim(coalesce(_name,''))) > 120 then
    raise exception 'Invalid organization name';
  end if;
  if _slug !~ '^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$' then
    raise exception 'Invalid organization slug';
  end if;
  if _business_type not in (
    'services','professional_services','technology_software','retail','ecommerce',
    'wholesale_distribution','manufacturing','hospitality','construction','healthcare_wellness','other'
  ) then
    raise exception 'Invalid business type';
  end if;
  insert into public.organizations(name, slug, business_type)
  values (trim(_name), lower(_slug), _business_type)
  returning id into new_id;
  insert into public.organization_members(organization_id, user_id, role)
  values (new_id, auth.uid(), 'owner');
  return new_id;
end;
$$;
revoke all on function public.create_organization(text,text,text) from public;
grant execute on function public.create_organization(text,text,text) to authenticated;

-- Only organization owners/admins can change the company operating profile.
create or replace function public.update_organization_profile(
  _organization_id uuid,
  _business_type text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not public.has_org_role(_organization_id, array['owner','admin']::public.organization_role[]) then
    raise exception 'Owner or admin permission required';
  end if;
  if _business_type not in (
    'services','professional_services','technology_software','retail','ecommerce',
    'wholesale_distribution','manufacturing','hospitality','construction','healthcare_wellness','other'
  ) then
    raise exception 'Invalid business type';
  end if;
  update public.organizations
  set business_type = _business_type, updated_at = now()
  where id = _organization_id;
  if not found then raise exception 'Organization not found'; end if;
end;
$$;
revoke all on function public.update_organization_profile(uuid,text) from public;
grant execute on function public.update_organization_profile(uuid,text) to authenticated;
