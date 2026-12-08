import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync(
  "supabase/migrations/202612080007_security_definer_search_path_hardening.sql",
  "utf8",
);
const sourceFiles = [
  "supabase/migrations/202612080001_automation_approval_and_execution_ledger.sql",
  "supabase/migrations/202612080002_atomic_automation_execution_claim.sql",
  "supabase/migrations/202612080003_automation_execution_reconciliation.sql",
  "supabase/migrations/202612080004_server_authoritative_automation_entitlements.sql",
  "supabase/migrations/202612080005_automation_usage_summary_rpc.sql",
  "supabase/migrations/202612080006_organization_seat_entitlements.sql",
];

assert.match(
  migration,
  /revoke\s+create\s+on\s+schema\s+public\s+from\s+public\s*,\s*anon\s*,\s*authenticated\s*;/i,
  "client roles and PUBLIC must not be able to create shadow objects in public",
);

const privilegedFunctions = new Set();
for (const path of sourceFiles) {
  const sql = readFileSync(path, "utf8");
  const declarations = [...sql.matchAll(/create\s+or\s+replace\s+function\s+public\.([a-z0-9_]+)\s*\(([\s\S]*?)\)\s*returns[\s\S]*?\$\$;/gi)];
  for (const match of declarations) {
    if (/security\s+definer/i.test(match[0])) privilegedFunctions.add(match[1]);
  }
}
assert.equal(privilegedFunctions.size, 8, "expected the eight privileged RPCs to be covered");

for (const name of privilegedFunctions) {
  const statement = new RegExp(
    `alter\\s+function\\s+public\\.${name}\\s*\\([\\s\\S]*?\\)\\s+set\\s+search_path\\s*=\\s*pg_catalog\\s*,\\s*public\\s*,\\s*auth\\s*,\\s*pg_temp\\s*;`,
    "i",
  );
  assert.match(migration, statement, `missing hardened search_path for public.${name}`);
}
console.log("Security-definer search_path hardening checks passed.");
