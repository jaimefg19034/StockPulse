-- Harden every SECURITY DEFINER RPC introduced by the automation control plane.
-- Client roles must not be able to create objects in public and shadow unqualified names.
revoke create on schema public from public, anon, authenticated;

-- Keep PostgreSQL built-ins first, retain the trusted application/auth schemas,
-- and place temporary objects last so they cannot shadow application objects.
alter function public.decide_automation_task(uuid, uuid, text, text)
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.claim_automation_action_execution(uuid, uuid, uuid, text, text, text)
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.reconcile_automation_action_execution(uuid, uuid, uuid, text, text, text)
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.reserve_automation_run_usage(uuid, uuid, integer)
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.get_automation_usage_summary(uuid)
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.reserve_organization_member_seat(uuid, text)
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.release_organization_member_seat(uuid, uuid)
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.get_organization_seat_usage(uuid)
  set search_path = pg_catalog, public, auth, pg_temp;
