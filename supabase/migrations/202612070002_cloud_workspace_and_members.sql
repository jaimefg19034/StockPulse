-- STOCKPULSE SaaS cloud workspace snapshot.
-- Additive migration: preserves existing relational operational tables and policies.
create table public.workspace_snapshots (
  organization_id uuid primary key references public.organizations(id) on delete cascade,
  payload jsonb not null,
  version integer not null default 1 check (version >= 1),
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(payload) = 'object')
);
alter table public.workspace_snapshots enable row level security;
revoke all on public.workspace_snapshots from anon, authenticated;
grant select, insert, update on public.workspace_snapshots to authenticated;
create policy "members can read workspace snapshots"
on public.workspace_snapshots for select to authenticated
using (public.is_org_member(organization_id));
create policy "operators can create workspace snapshots"
on public.workspace_snapshots for insert to authenticated
with check (public.has_org_role(organization_id, array['owner','admin','manager','operator']::public.organization_role[]) and updated_by = (select auth.uid()));
create policy "operators can update workspace snapshots"
on public.workspace_snapshots for update to authenticated
using (public.has_org_role(organization_id, array['owner','admin','manager','operator']::public.organization_role[]))
with check (public.has_org_role(organization_id, array['owner','admin','manager','operator']::public.organization_role[]) and updated_by = (select auth.uid()));

-- Server-side membership administration: never permit a client to self-assign roles.
create or replace function public.set_organization_member_role(
  _organization_id uuid,
  _member_user_id uuid,
  _role public.organization_role
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare caller_role public.organization_role;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select role into caller_role from public.organization_members
  where organization_id = _organization_id and user_id = auth.uid();
  if caller_role is null or caller_role not in ('owner','admin') then raise exception 'Admin permission required'; end if;
  if _role = 'owner' then raise exception 'Owner role transfer requires a separate verified process'; end if;
  if caller_role = 'admin' and _role = 'admin' then raise exception 'Only an owner can grant admin role'; end if;
  update public.organization_members set role = _role
  where organization_id = _organization_id and user_id = _member_user_id;
  if not found then raise exception 'Membership not found'; end if;
end;
$$;
revoke all on function public.set_organization_member_role(uuid, uuid, public.organization_role) from public;
grant execute on function public.set_organization_member_role(uuid, uuid, public.organization_role) to authenticated;
