-- STOCKPULSE SaaS core schema
-- Apply once to a new Supabase project. Review policies before production launch.
create extension if not exists pgcrypto;

create type public.organization_role as enum ('owner','admin','manager','operator','viewer');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 120),
  slug text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organization_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.organization_role not null default 'operator',
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);
create index organization_members_user_idx on public.organization_members(user_id);

create or replace function public.is_org_member(_organization_id uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = _organization_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.has_org_role(_organization_id uuid, _roles public.organization_role[])
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = _organization_id
      and m.user_id = (select auth.uid())
      and m.role = any(_roles)
  );
$$;

create or replace function public.create_organization(_name text, _slug text)
returns uuid
language plpgsql security definer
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
  insert into public.organizations(name, slug)
  values (trim(_name), lower(_slug)) returning id into new_id;
  insert into public.organization_members(organization_id, user_id, role)
  values (new_id, auth.uid(), 'owner');
  return new_id;
end;
$$;

create table public.warehouses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  address text,
  latitude double precision,
  longitude double precision,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  check ((latitude is null and longitude is null) or (latitude between -90 and 90 and longitude between -180 and 180))
);
create unique index warehouses_one_primary_per_org on public.warehouses(organization_id) where is_primary;

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  category text,
  email text,
  phone text,
  lead_time_days numeric(10,2) check (lead_time_days is null or lead_time_days >= 0),
  declared_reliability numeric(5,2) check (declared_reliability is null or declared_reliability between 0 and 100),
  latitude double precision,
  longitude double precision,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  check ((latitude is null and longitude is null) or (latitude between -90 and 90 and longitude between -180 and 180))
);
create index suppliers_org_name_idx on public.suppliers(organization_id, name);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  sku text not null,
  name text not null,
  category text,
  supplier_id uuid,
  unit_cost numeric(14,4) not null default 0 check (unit_cost >= 0),
  unit_price numeric(14,4) check (unit_price is null or unit_price >= 0),
  safety_stock numeric(14,3) not null default 0 check (safety_stock >= 0),
  reorder_point numeric(14,3) check (reorder_point is null or reorder_point >= 0),
  active boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, sku),
  unique (organization_id, id),
  foreign key (organization_id, supplier_id) references public.suppliers(organization_id, id)
);
create index products_org_category_idx on public.products(organization_id, category);

-- Authoritative on-hand balance per SKU and warehouse. Changes are applied only
-- through the transactional apply_stock_movement() function below.
create table public.inventory_balances (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  warehouse_id uuid not null,
  product_id uuid not null,
  on_hand numeric(14,3) not null default 0 check (on_hand >= 0),
  reserved numeric(14,3) not null default 0 check (reserved >= 0 and reserved <= on_hand),
  updated_at timestamptz not null default now(),
  primary key (organization_id, warehouse_id, product_id),
  foreign key (organization_id, warehouse_id) references public.warehouses(organization_id, id),
  foreign key (organization_id, product_id) references public.products(organization_id, id)
);
create index inventory_balances_org_product_idx on public.inventory_balances(organization_id, product_id);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  warehouse_id uuid,
  product_id uuid not null,
  movement_type text not null check (movement_type in ('opening_balance','receipt','sale','adjustment','transfer_in','transfer_out','return','damage')),
  quantity_delta numeric(14,3) not null check (quantity_delta <> 0),
  reference text,
  reason text,
  occurred_at timestamptz not null default now(),
  created_by uuid references auth.users(id),
  idempotency_key text not null,
  foreign key (organization_id, warehouse_id) references public.warehouses(organization_id, id),
  foreign key (organization_id, product_id) references public.products(organization_id, id),
  unique (organization_id, idempotency_key)
);
create index stock_movements_org_product_date_idx on public.stock_movements(organization_id, product_id, occurred_at desc);

create table public.sales_history (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  product_id uuid not null,
  warehouse_id uuid,
  sold_on date not null,
  quantity numeric(14,3) not null check (quantity >= 0),
  source_batch_id uuid,
  created_at timestamptz not null default now(),
  foreign key (organization_id, product_id) references public.products(organization_id, id),
  foreign key (organization_id, warehouse_id) references public.warehouses(organization_id, id)
);
create index sales_history_org_product_date_idx on public.sales_history(organization_id, product_id, sold_on);

create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  order_reference text not null,
  supplier_id uuid not null,
  warehouse_id uuid not null,
  status text not null default 'draft' check (status in ('draft','pending_approval','approved','sent','partially_received','completed','cancelled')),
  currency char(3) not null default 'EUR',
  order_date date not null default current_date,
  expected_date date,
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, order_reference),
  unique (organization_id, id),
  foreign key (organization_id, supplier_id) references public.suppliers(organization_id, id),
  foreign key (organization_id, warehouse_id) references public.warehouses(organization_id, id),
  check (expected_date is null or expected_date >= order_date)
);

create table public.purchase_order_lines (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  purchase_order_id uuid not null,
  product_id uuid not null,
  quantity_ordered numeric(14,3) not null check (quantity_ordered > 0),
  unit_cost numeric(14,4) not null check (unit_cost >= 0),
  created_at timestamptz not null default now(),
  foreign key (organization_id, purchase_order_id) references public.purchase_orders(organization_id, id) on delete cascade,
  foreign key (organization_id, product_id) references public.products(organization_id, id),
  unique (organization_id, id)
);
create index purchase_orders_org_status_date_idx on public.purchase_orders(organization_id, status, expected_date);

create table public.purchase_order_receipts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  purchase_order_line_id uuid not null,
  quantity_received numeric(14,3) not null check (quantity_received >= 0),
  quantity_accepted numeric(14,3) not null check (quantity_accepted >= 0 and quantity_accepted <= quantity_received),
  received_at timestamptz not null default now(),
  reference text,
  created_by uuid references auth.users(id),
  idempotency_key text,
  foreign key (organization_id, purchase_order_line_id) references public.purchase_order_lines(organization_id, id),
  unique (organization_id, idempotency_key)
);

create table public.automation_rules (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  trigger_type text not null,
  conditions jsonb not null default '{}'::jsonb,
  action_type text not null,
  approval_required boolean not null default true,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id)
);

create table public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  rule_id uuid,
  status text not null check (status in ('queued','running','succeeded','partial','failed','cancelled')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  scanned_count integer not null default 0,
  created_task_count integer not null default 0,
  error_summary text,
  idempotency_key text,
  foreign key (organization_id, rule_id) references public.automation_rules(organization_id, id),
  unique (organization_id, id),
  unique (organization_id, idempotency_key)
);

create table public.automation_tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  run_id uuid,
  task_type text not null,
  entity_type text not null,
  entity_id uuid,
  title text not null,
  evidence jsonb not null default '{}'::jsonb,
  proposed_action jsonb not null default '{}'::jsonb,
  priority text not null default 'normal' check (priority in ('low','normal','high','critical')),
  status text not null default 'pending' check (status in ('pending','approved','in_progress','completed','dismissed','failed')),
  assigned_to uuid references auth.users(id),
  due_at timestamptz,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  idempotency_key text,
  foreign key (organization_id, run_id) references public.automation_runs(organization_id, id),
  unique (organization_id, idempotency_key)
);
create index automation_tasks_org_status_idx on public.automation_tasks(organization_id, status, priority, created_at desc);

create table public.integration_connections (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  provider text not null,
  display_name text not null,
  status text not null default 'disconnected' check (status in ('disconnected','pending','connected','error','paused')),
  granted_scopes jsonb not null default '[]'::jsonb,
  secret_reference text,
  last_synced_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, provider, display_name)
);
-- secret_reference is a pointer to a server-side secret manager entry, never a raw token.

create table public.organization_subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null unique references public.organizations(id) on delete cascade,
  billing_provider text not null default 'stripe',
  provider_customer_id text,
  provider_subscription_id text unique,
  plan_key text not null default 'trial',
  status text not null default 'incomplete',
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);
-- Subscription writes must come from a verified server-side billing webhook.

create table public.activity_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid references auth.users(id),
  event_type text not null,
  entity_type text,
  entity_id uuid,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index activity_events_org_date_idx on public.activity_events(organization_id, created_at desc);

-- The only client-facing path for changing physical stock. The ledger row and
-- warehouse balance update commit or roll back together.
create or replace function public.apply_stock_movement(
  _organization_id uuid,
  _warehouse_id uuid,
  _product_id uuid,
  _movement_type text,
  _quantity_delta numeric,
  _reference text,
  _reason text,
  _idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $
declare
  movement_id uuid;
  prior public.stock_movements%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not public.has_org_role(_organization_id, array['owner','admin','manager','operator']::public.organization_role[]) then
    raise exception 'Insufficient organization permissions';
  end if;
  if _movement_type not in ('opening_balance','receipt','sale','adjustment','transfer_in','transfer_out','return','damage') then
    raise exception 'Invalid movement type';
  end if;
  if _quantity_delta is null or _quantity_delta = 0 then raise exception 'Quantity delta must be non-zero'; end if;
  if coalesce(trim(_idempotency_key),'') = '' then raise exception 'Idempotency key is required'; end if;
  if _movement_type in ('opening_balance','receipt','transfer_in','return') and _quantity_delta < 0 then
    raise exception 'This movement type requires a positive quantity';
  end if;
  if _movement_type in ('sale','transfer_out','damage') and _quantity_delta > 0 then
    raise exception 'This movement type requires a negative quantity';
  end if;

  insert into public.stock_movements(
    organization_id, warehouse_id, product_id, movement_type,
    quantity_delta, reference, reason, created_by, idempotency_key
  ) values (
    _organization_id, _warehouse_id, _product_id, _movement_type,
    _quantity_delta, _reference, _reason, auth.uid(), _idempotency_key
  )
  on conflict (organization_id, idempotency_key) do nothing
  returning id into movement_id;

  if movement_id is null then
    select * into prior from public.stock_movements
    where organization_id = _organization_id and idempotency_key = _idempotency_key;
    if prior.warehouse_id is distinct from _warehouse_id
      or prior.product_id is distinct from _product_id
      or prior.movement_type is distinct from _movement_type
      or prior.quantity_delta is distinct from _quantity_delta then
      raise exception 'Idempotency key was already used with a different payload';
    end if;
    return prior.id;
  end if;

  insert into public.inventory_balances(organization_id, warehouse_id, product_id, on_hand)
  values (_organization_id, _warehouse_id, _product_id, _quantity_delta)
  on conflict (organization_id, warehouse_id, product_id)
  do update set on_hand = public.inventory_balances.on_hand + excluded.on_hand,
                updated_at = now();

  return movement_id;
end;
$;

-- Purchasing approval and receipt posting are server-side transactions.
create or replace function public.approve_purchase_order(_organization_id uuid, _purchase_order_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not public.has_org_role(_organization_id, array['owner','admin','manager']::public.organization_role[]) then
    raise exception 'Manager approval required';
  end if;
  update public.purchase_orders
  set status = 'approved', approved_by = auth.uid(), approved_at = now(), updated_at = now()
  where organization_id = _organization_id and id = _purchase_order_id
    and status in ('draft','pending_approval')
  returning id into v_id;
  if v_id is null then raise exception 'Purchase order not found or not approvable'; end if;
  return v_id;
end;
$;

create or replace function public.receive_purchase_order_line(
  _organization_id uuid,
  _purchase_order_line_id uuid,
  _quantity_received numeric,
  _quantity_accepted numeric,
  _reference text,
  _idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $
declare
  v_warehouse_id uuid;
  v_product_id uuid;
  v_order_ref text;
  v_order_status text;
  v_ordered numeric;
  v_received_before numeric;
  v_accepted_before numeric;
  v_receipt_id uuid;
  v_existing public.purchase_order_receipts%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not public.has_org_role(_organization_id, array['owner','admin','manager','operator']::public.organization_role[]) then
    raise exception 'Insufficient organization permissions';
  end if;
  if _quantity_received is null or _quantity_received <= 0
    or _quantity_accepted is null or _quantity_accepted < 0
    or _quantity_accepted > _quantity_received then
    raise exception 'Invalid received or accepted quantity';
  end if;
  if coalesce(trim(_idempotency_key),'') = '' then raise exception 'Idempotency key is required'; end if;

  select po.warehouse_id, pol.product_id, po.order_reference, po.status, pol.quantity_ordered
  into v_warehouse_id, v_product_id, v_order_ref, v_order_status, v_ordered
  from public.purchase_order_lines pol
  join public.purchase_orders po
    on po.organization_id = pol.organization_id and po.id = pol.purchase_order_id
  where pol.organization_id = _organization_id and pol.id = _purchase_order_line_id
  for update of pol;

  if not found then raise exception 'Purchase order line not found'; end if;
  if v_order_status not in ('approved','sent','partially_received') then
    raise exception 'Purchase order must be approved before receiving goods';
  end if;

  insert into public.purchase_order_receipts(
    organization_id, purchase_order_line_id, quantity_received,
    quantity_accepted, reference, created_by, idempotency_key
  ) values (
    _organization_id, _purchase_order_line_id, _quantity_received,
    _quantity_accepted, _reference, auth.uid(), _idempotency_key
  )
  on conflict (organization_id, idempotency_key) do nothing
  returning id into v_receipt_id;

  if v_receipt_id is null then
    select * into v_existing from public.purchase_order_receipts
    where organization_id = _organization_id and idempotency_key = _idempotency_key;
    if v_existing.purchase_order_line_id is distinct from _purchase_order_line_id
      or v_existing.quantity_received is distinct from _quantity_received
      or v_existing.quantity_accepted is distinct from _quantity_accepted then
      raise exception 'Idempotency key was already used with a different receipt';
    end if;
    return v_existing.id;
  end if;

  select coalesce(sum(quantity_received),0), coalesce(sum(quantity_accepted),0)
  into v_received_before, v_accepted_before
  from public.purchase_order_receipts
  where organization_id = _organization_id and purchase_order_line_id = _purchase_order_line_id;

  if v_received_before > v_ordered then raise exception 'Received quantity exceeds ordered quantity'; end if;

  if _quantity_accepted > 0 then
    perform public.apply_stock_movement(
      _organization_id, v_warehouse_id, v_product_id, 'receipt',
      _quantity_accepted, coalesce(_reference,v_order_ref),
      'Accepted purchase-order receipt', 'receipt:' || _idempotency_key
    );
  end if;

  update public.purchase_orders
  set status = case when exists (
    select 1
    from public.purchase_order_lines pol
    where pol.organization_id = _organization_id
      and pol.purchase_order_id = public.purchase_orders.id
      and not exists (
        select 1 from public.purchase_order_receipts r
        where r.organization_id = _organization_id
          and r.purchase_order_line_id = pol.id
        group by r.purchase_order_line_id
        having sum(r.quantity_accepted) >= pol.quantity_ordered
      )
  ) then 'partially_received' else 'completed' end,
  updated_at = now()
  where organization_id = _organization_id
    and id = (select purchase_order_id from public.purchase_order_lines where organization_id = _organization_id and id = _purchase_order_line_id);

  return v_receipt_id;
end;
$;

-- Enable RLS on every tenant-owned table.
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.warehouses enable row level security;
alter table public.suppliers enable row level security;
alter table public.products enable row level security;
alter table public.inventory_balances enable row level security;
alter table public.stock_movements enable row level security;
alter table public.sales_history enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.purchase_order_lines enable row level security;
alter table public.purchase_order_receipts enable row level security;
alter table public.automation_rules enable row level security;
alter table public.automation_runs enable row level security;
alter table public.automation_tasks enable row level security;
alter table public.integration_connections enable row level security;
alter table public.organization_subscriptions enable row level security;
alter table public.activity_events enable row level security;

revoke all on function public.is_org_member(uuid) from public;
revoke all on function public.has_org_role(uuid, public.organization_role[]) from public;
revoke all on function public.create_organization(text, text) from public;
revoke all on function public.apply_stock_movement(uuid, uuid, uuid, text, numeric, text, text, text) from public;
revoke all on function public.approve_purchase_order(uuid, uuid) from public;
revoke all on function public.receive_purchase_order_line(uuid, uuid, numeric, numeric, text, text) from public;
grant execute on function public.is_org_member(uuid) to authenticated;
grant execute on function public.has_org_role(uuid, public.organization_role[]) to authenticated;
grant execute on function public.create_organization(text, text) to authenticated;
grant execute on function public.apply_stock_movement(uuid, uuid, uuid, text, numeric, text, text, text) to authenticated;
grant execute on function public.approve_purchase_order(uuid, uuid) to authenticated;
grant execute on function public.receive_purchase_order_line(uuid, uuid, numeric, numeric, text, text) to authenticated;

-- Explicit grants complement RLS; policies remain the row-level security boundary.
revoke all on public.organizations, public.organization_members, public.warehouses, public.suppliers, public.products, public.inventory_balances, public.stock_movements, public.sales_history, public.purchase_orders, public.purchase_order_lines, public.purchase_order_receipts, public.automation_rules, public.automation_runs, public.automation_tasks, public.integration_connections, public.organization_subscriptions, public.activity_events from anon, authenticated;
grant select, update on public.organizations to authenticated;
grant select on public.organization_members to authenticated;
grant select, insert, update, delete on public.warehouses, public.suppliers, public.products,
  public.sales_history, public.purchase_orders, public.purchase_order_lines,
  public.automation_rules, public.automation_runs,
  public.automation_tasks, public.integration_connections to authenticated;
grant select on public.inventory_balances, public.stock_movements, public.purchase_order_receipts to authenticated;
grant select on public.organization_subscriptions to authenticated;
grant select, insert on public.activity_events to authenticated;

create policy "organization members can read their organizations"
on public.organizations for select to authenticated
using (public.is_org_member(id));
create policy "owners and admins can update their organizations"
on public.organizations for update to authenticated
using (public.has_org_role(id, array['owner','admin']::public.organization_role[]))
with check (public.has_org_role(id, array['owner','admin']::public.organization_role[]));

create policy "members can read memberships in their organization"
on public.organization_members for select to authenticated
using (public.is_org_member(organization_id));

-- Membership creation/invitations and role changes are intentionally not exposed
-- as direct table writes. Add a verified server-side invitation flow before launch.

create policy "members can read warehouses" on public.warehouses
for select to authenticated using (public.is_org_member(organization_id));
create policy "managers can insert warehouses" on public.warehouses
for insert to authenticated with check (public.has_org_role(organization_id, array['owner','admin','manager']::public.organization_role[]));
create policy "managers can update warehouses" on public.warehouses
for update to authenticated using (public.has_org_role(organization_id, array['owner','admin','manager']::public.organization_role[]))
with check (public.has_org_role(organization_id, array['owner','admin','manager']::public.organization_role[]));
create policy "admins can delete warehouses" on public.warehouses
for delete to authenticated using (public.has_org_role(organization_id, array['owner','admin']::public.organization_role[]));

-- Operational tables: members can read; operator and above can create/update;
-- deletion is restricted to managers/admins.
do $$
declare t text;
begin
  foreach t in array array['suppliers','products','sales_history','purchase_order_lines','automation_rules','automation_runs','automation_tasks'] loop
    execute format('create policy %I on public.%I for select to authenticated using (public.is_org_member(organization_id))', t || ' members read', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.has_org_role(organization_id, array[''owner'',''admin'',''manager'',''operator'']::public.organization_role[]))', t || ' operators insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.has_org_role(organization_id, array[''owner'',''admin'',''manager'',''operator'']::public.organization_role[])) with check (public.has_org_role(organization_id, array[''owner'',''admin'',''manager'',''operator'']::public.organization_role[]))', t || ' operators update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.has_org_role(organization_id, array[''owner'',''admin'',''manager'']::public.organization_role[]))', t || ' managers delete', t);
  end loop;
end $$;

create policy "members can read inventory balances" on public.inventory_balances
for select to authenticated using (public.is_org_member(organization_id));
create policy "members can read stock movements" on public.stock_movements
for select to authenticated using (public.is_org_member(organization_id));
-- No direct client writes/deletes to balances or the movement ledger. Use the
-- audited, idempotent apply_stock_movement() function for stock changes.

create policy "admins can read integration connections" on public.integration_connections
for select to authenticated using (public.has_org_role(organization_id, array['owner','admin']::public.organization_role[]));
create policy "admins can create integration connections" on public.integration_connections
for insert to authenticated with check (public.has_org_role(organization_id, array['owner','admin']::public.organization_role[]));
create policy "admins can update integration connections" on public.integration_connections
for update to authenticated using (public.has_org_role(organization_id, array['owner','admin']::public.organization_role[]))
with check (public.has_org_role(organization_id, array['owner','admin']::public.organization_role[]));
create policy "admins can delete integration connections" on public.integration_connections
for delete to authenticated using (public.has_org_role(organization_id, array['owner','admin']::public.organization_role[]));

create policy "owners and admins can read subscription status" on public.organization_subscriptions
for select to authenticated using (public.has_org_role(organization_id, array['owner','admin']::public.organization_role[]));
-- No client write policies on subscriptions. A verified billing webhook updates this table.

create policy "members can read purchase orders" on public.purchase_orders
for select to authenticated using (public.is_org_member(organization_id));
create policy "operators can create purchase orders" on public.purchase_orders
for insert to authenticated with check (public.has_org_role(organization_id, array['owner','admin','manager','operator']::public.organization_role[]));
create policy "managers can update purchase orders" on public.purchase_orders
for update to authenticated using (public.has_org_role(organization_id, array['owner','admin','manager']::public.organization_role[]))
with check (public.has_org_role(organization_id, array['owner','admin','manager']::public.organization_role[]));
create policy "managers can delete purchase orders" on public.purchase_orders
for delete to authenticated using (public.has_org_role(organization_id, array['owner','admin','manager']::public.organization_role[]));
create policy "members can read purchase receipts" on public.purchase_order_receipts
for select to authenticated using (public.is_org_member(organization_id));
-- Receipt writes are only possible through receive_purchase_order_line(), which
-- posts accepted units to the movement ledger and warehouse balance atomically.

create policy "members can read activity events" on public.activity_events
for select to authenticated using (public.is_org_member(organization_id));
create policy "members can append activity events" on public.activity_events
for insert to authenticated with check (public.is_org_member(organization_id) and actor_id = (select auth.uid()));

-- No UPDATE or DELETE policy on activity_events: audit history is append-only for clients.

-- Note: run Supabase RLS tests with at least two organizations and all five roles
-- before onboarding any customer. These policies are a starting migration, not
-- a substitute for application-specific authorization review.
