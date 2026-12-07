-- Run only after enabling pg_cron, pg_net and Vault in Supabase.
-- Store these two secrets in Vault first:
--   stockpulse_functions_url = https://<project-ref>.supabase.co/functions/v1
--   stockpulse_automation_cron_secret = same random value as AUTOMATION_CRON_SECRET
-- Never commit actual secrets to this repository.
select cron.schedule(
  'stockpulse-hourly-automation',
  '15 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'stockpulse_functions_url') || '/run-automations',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'stockpulse_automation_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 10000
  );
  $$
);
