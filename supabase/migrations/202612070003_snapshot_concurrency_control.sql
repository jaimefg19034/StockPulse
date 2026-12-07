-- Optimistic concurrency control for cloud workspace snapshots.
-- Clients can read snapshots but must use this RPC to write them.
revoke insert, update on public.workspace_snapshots from authenticated;

create or replace function public.save_workspace_snapshot(
  _organization_id uuid,
  _payload jsonb,
  _expected_version integer
)
returns table(version integer, updated_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare current_version integer; next_version integer; saved_at timestamptz;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not public.has_org_role(_organization_id, array['owner','admin','manager','operator']::public.organization_role[]) then
    raise exception 'Insufficient organization permissions';
  end if;
  if _payload is null or jsonb_typeof(_payload) <> 'object' then raise exception 'Workspace payload must be a JSON object'; end if;
  if pg_column_size(_payload) > 10000000 then raise exception 'Workspace snapshot exceeds the 10 MB limit'; end if;
  select s.version into current_version
  from public.workspace_snapshots s
  where s.organization_id = _organization_id
  for update;
  if not found then
    if coalesce(_expected_version,0) <> 0 then raise exception 'Cloud snapshot changed. Refresh before uploading.'; end if;
    next_version := 1;
    insert into public.workspace_snapshots(organization_id,payload,version,updated_by,updated_at)
    values(_organization_id,_payload,next_version,auth.uid(),now())
    returning workspace_snapshots.updated_at into saved_at;
  else
    if current_version <> _expected_version then raise exception 'Cloud snapshot changed. Refresh before uploading.'; end if;
    next_version := current_version + 1;
    update public.workspace_snapshots
    set payload = _payload, version = next_version, updated_by = auth.uid(), updated_at = now()
    where organization_id = _organization_id
    returning workspace_snapshots.updated_at into saved_at;
  end if;
  return query select next_version, saved_at;
end;
$$;
revoke all on function public.save_workspace_snapshot(uuid,jsonb,integer) from public;
grant execute on function public.save_workspace_snapshot(uuid,jsonb,integer) to authenticated;
