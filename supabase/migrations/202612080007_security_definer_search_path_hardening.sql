-- Harden every SECURITY DEFINER RPC in the STOCKPULSE Supabase control plane.
-- Client roles must not be able to create objects in public and shadow unqualified names.
revoke create on schema public from public, anon, authenticated;

-- Keep PostgreSQL built-ins first, retain the trusted application/auth schemas,
-- and place temporary objects last so they cannot shadow application objects.
-- Core SaaS / inventory RPCs (including the historical create_organization overload).
alter function public.is_org_member(uuid)
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.has_org_role(uuid, public.organization_role[])
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.create_organization(text, text)
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.apply_stock_movement(uuid, uuid, uuid, text, numeric, text, text, text)
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.approve_purchase_order(uuid, uuid)
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.receive_purchase_order_line(uuid, uuid, numeric, numeric, text, text)
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.set_organization_member_role(uuid, uuid, public.organization_role)
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.save_workspace_snapshot(uuid, jsonb, integer)
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.create_organization(text, text, text)
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.update_organization_profile(uuid, text)
  set search_path = pg_catalog, public, auth, pg_temp;

-- Automation approvals, execution, reconciliation and plan entitlements.
alter function public.decide_automation_task(uuid, uuid, text, text)
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.claim_automation_action_execution(uuid, uuid, uuid, text, text, text)
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.reconcile_automation_action_execution(uuid, uuid, text, text, text)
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

-- Plan feature entitlement RPC and trigger guard added in migration 008.
alter function public.get_organization_entitlements(uuid)
  set search_path = pg_catalog, public, auth, pg_temp;
alter function public.enforce_plan_feature_limits()
  set search_path = pg_catalog, public, auth, pg_temp;
