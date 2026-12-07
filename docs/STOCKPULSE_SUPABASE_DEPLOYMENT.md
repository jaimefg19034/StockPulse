# STOCKPULSE — Supabase, Edge Functions, Stripe and deployment

This repository contains the client integration and server functions. They are **not live** until a Supabase project is created, migrations are applied, secrets are configured and functions are deployed.

## 1. Create a Supabase project

1. Create a new project at https://supabase.com/dashboard.
2. Copy the Project URL and the publishable key (or legacy anon key).
3. In Authentication → URL Configuration, set the production Site URL and add the exact Vercel Preview/Production URLs to Redirect URLs.
4. Keep email confirmation enabled for production. Configure SMTP before inviting customers.
5. Never put the service_role key in the browser or in committed files.

## 2. Apply migrations in order

Run the SQL files in the Supabase SQL Editor or with Supabase CLI:

- `supabase/migrations/202612070001_stockpulse_saas_core.sql`
- `supabase/migrations/202612070002_cloud_workspace_and_members.sql`
- `supabase/migrations/202612070003_snapshot_concurrency_control.sql`
- `supabase/migrations/202612070004_organization_business_profiles.sql`

Apply each exactly once to a new project. Review the SQL and run the test matrix in `supabase/tests/README.md` before using real customer data.

The first migration creates organizations, memberships, warehouses, suppliers, products, per-warehouse balances, movement ledger, sales history, purchase orders, receipts, automation rules/runs/tasks, integrations, subscriptions and activity events. The second adds tenant-scoped cloud snapshots and role management. The third adds optimistic concurrency control for cloud snapshots. The third adds version-checked writes to prevent silent overwrites when multiple team members sync concurrently. The fourth stores each organization’s business type, validates it server-side during organization creation, and adds an owner/admin-only profile update RPC.

## 3. Configure local client connection

Open STOCKPULSE → SaaS & Conexiones. Enter:
- Project URL: `https://<project-ref>.supabase.co`
- Publishable/anon key: the public browser key from Project Settings → API.

The key is stored in this browser only. It is not a service-role key. RLS is the security boundary. Create the first account and choose the company name and business type in the onboarding step. If email confirmation is enabled, verify the address and sign in; the company profile is retained in Supabase Auth metadata until the organization is created. The organization profile is then stored in the database and applied to the workspace modules. Existing users can create an organization with its type or update the active organization profile as an owner/admin. Upload local data explicitly after checking it.

## 4. Configure Edge Function secrets

Set these as Supabase Edge Function secrets; do not commit them:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `APP_BASE_URL` (exact canonical origin, no trailing slash; use the actual deployed STOCKPULSE origin)
- `AUTOMATION_CRON_SECRET` (long random secret)
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_STARTER`
- `STRIPE_PRICE_GROWTH`
- `STRIPE_PRICE_SCALE`
- `RESEND_API_KEY`
- `FROM_EMAIL` (verified sender domain)

The Stripe and Resend secrets may be added later. Authentication, cloud snapshots and organization management do not require them.

## 5. Deploy functions

Install Supabase CLI and link the project, then deploy:

```bash
supabase login
supabase link --project-ref <project-ref>
supabase secrets set SUPABASE_URL=... SUPABASE_ANON_KEY=... SUPABASE_SERVICE_ROLE_KEY=... APP_BASE_URL=...
supabase functions deploy invite-member
supabase functions deploy create-checkout-session
supabase functions deploy create-portal-session
supabase functions deploy send-supplier-email
supabase functions deploy stripe-webhook --no-verify-jwt
supabase functions deploy run-automations --no-verify-jwt
```

Set the additional Stripe/Resend/cron secrets before testing those features. Confirm function logs contain no secrets.

## 6. Stripe billing

1. Create three recurring EUR prices in Stripe: Starter, Growth and Scale.
2. Set the three `STRIPE_PRICE_*` secrets to their Price IDs.
3. Configure a webhook endpoint at `https://<project-ref>.supabase.co/functions/v1/stripe-webhook`.
4. Subscribe to `checkout.session.completed`, `customer.subscription.updated` and `customer.subscription.deleted`.
5. Store the webhook signing secret as `STRIPE_WEBHOOK_SECRET`.
6. Test checkout, renewal, cancellation and portal access in Stripe test mode before switching to live mode.

The proposed 29/79/199 EUR prices in the UI are hypotheses for customer validation, not published offers. The server uses Stripe Price IDs; it never trusts an amount supplied by the browser.

## 7. Scheduled automation

1. Set `AUTOMATION_CRON_SECRET` as an Edge Function secret.
2. Enable pg_cron, pg_net and Vault in Supabase.
3. Add Vault secrets named `stockpulse_functions_url` and `stockpulse_automation_cron_secret`.
4. Run `supabase/schedules/stockpulse-daily-automation.sql`.
5. Inspect Edge Function logs and the `automation_runs` / `automation_tasks` tables.

The current scheduled worker reads the latest organization workspace snapshot once per day. It creates explainable tasks for replenishment, overdue orders, supplier reliability and excess stock. It does not create purchase orders or send supplier messages automatically. Email sending requires a task to be approved by a user.

## 8. Email follow-up

Verify a sending domain with Resend and set `RESEND_API_KEY` and `FROM_EMAIL`. A user with an eligible organization role must approve a late-delivery task before the send action is available. The Edge Function checks the task status and uses the supplier email captured in the approved task evidence. Review legal requirements, opt-out handling and customer consent before production use.

## 9. Current product boundaries

- Cloud sync is an explicit versioned JSON snapshot per organization. It is not yet a full bidirectional sync of every normalized relational table.
- Existing browser modules still operate on local workspace state. Downloading a cloud snapshot replaces that browser's local workspace after confirmation. Service customers, projects and service invoices are stored in that same workspace snapshot; the browser initializes the new collections when opening older snapshots. Service invoices can be linked to partial treasury collections, but this remains an operational receivables register rather than fiscal invoicing or statutory accounting.
- The scheduled automation worker uses the cloud snapshot, not an external ERP connector.
- Excel/CSV import is available. Shopify, WooCommerce, Xero, QuickBooks, Slack and generic API connectors are roadmap items, not live integrations.
- Forecasting is an explainable moving-average baseline with bounded trend adjustment, not a validated machine-learning model.
- Stripe checkout and Resend email require secrets and external configuration.
- Test multi-tenant isolation with at least two organizations and all five roles before inviting real companies.


## 10. Organization onboarding and workspace profiles

The signup flow captures the company name and one operating profile: services, professional services/consulting, technology/software, physical retail, ecommerce, wholesale/distribution, manufacturing, hospitality, construction, healthcare/wellness or other. Signup stores these values as Supabase Auth user metadata so the onboarding can resume after email confirmation. On first authenticated session, the client creates the organization through the validated `create_organization(name, slug, business_type)` RPC. The organization stores `business_type`; it is not inferred from the user's browser.

Owners/admins can change the active organization's profile through `update_organization_profile`. The current browser workspace applies profile visibility and persists the profile in cloud snapshots. Service and professional-services profiles hide the physical inventory, purchasing, supplier and stock-demand modules; product businesses retain them. The current profile mapping is a first modularization step, not a complete feature-entitlement system. Apply migration 004 before testing this flow.
