# STOCKPULSE database security test plan

Do not connect real customer data until these tests pass in a non-production Supabase project.

## Test fixtures

Create two authenticated users:
- User A, owner of Organization A.
- User B, owner of Organization B.
- Add an operator and a viewer to Organization A.

Create one warehouse, supplier, product, purchase order and automation task in each organization.

## Required allow/deny assertions

| Actor | Operation | Expected |
|---|---|---|
| A owner | Read/update Organization A | Allow |
| A owner | Read Organization B | Deny / zero rows |
| A operator | Read and update Organization A product | Allow |
| A operator | Delete Organization A product | Deny |
| A viewer | Read Organization A product | Allow |
| A viewer | Insert/update/delete product | Deny |
| A operator | Insert stock movement in Organization A | Allow |
| A operator | Insert movement referencing Organization B product | Deny |
| A operator | Insert receipt for Organization A purchase line | Allow |
| A operator | Insert receipt referencing Organization B purchase line | Deny |
| A member | Read Organization A activity events | Allow |
| A member | Update/delete activity event | Deny |
| Anonymous | Read or mutate tenant tables | Deny |

## Integrity assertions

- A purchase order must not increase on-hand stock.
- Only accepted receipt quantity increases on-hand stock.
- Replaying an import/run/webhook idempotency key must not create duplicates.
- A SKU cannot be duplicated within an organization, but the same SKU may exist in another organization.
- A user cannot change a record's organization_id to move it to another tenant.
- A viewer cannot approve a purchase or change roles.
- Every approval, import, export and destructive action emits an activity event.

Use pgTAP with `supabase test db` and add executable tests for every policy. The table above is a required acceptance matrix, not a claim that tests have already run.
