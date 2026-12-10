-- Migration: UddoktaPay gateway + BDT / Asia/Dhaka platform defaults
--
-- 1. Upserts the platform-level localization settings record so that
--    new installs default to BDT currency and Asia/Dhaka timezone without
--    requiring a manual trip to Super Admin → Localization.
--
-- 2. Registers the UddoktaPay payment gateway entry in
--    `payment_gateway_settings` so it appears in Admin → Payment Gateways
--    and can be enabled, configured and set as default from the UI.
--
-- Existing localization records are NOT overwritten — this only inserts the
-- row when none yet exists, so tenants that have already configured their
-- own currency / timezone are unaffected.

-- ── 0. Extend payment_method enum ──────────────────────────────────────────

ALTER TYPE public.payment_method ADD VALUE IF NOT EXISTS 'uddoktapay';

-- ── 1. Platform localization defaults ──────────────────────────────────────

-- The UNIQUE constraint is (scope, organization_id, workspace_id, user_id, key).
-- Platform-scoped rows leave the three FK columns NULL.
INSERT INTO public.settings (scope, organization_id, workspace_id, user_id, key, value)
VALUES (
  'platform',
  NULL,
  NULL,
  NULL,
  'localization',
  jsonb_build_object(
    'default_currency',    'BDT',
    'default_timezone',    'Asia/Dhaka',
    'enabled_currencies',  jsonb_build_array('BDT'),
    'enabled_timezones',   jsonb_build_array('Asia/Dhaka'),
    'default_language',    'en',
    'enabled_languages',   jsonb_build_array('en'),
    'date_format',         'DD/MM/YYYY',
    'time_format',         '12h',
    'rtl_auto',            false,
    'allow_user_language', true,
    'fallback_language',   'en'
  )
)
ON CONFLICT (scope, organization_id, workspace_id, user_id, key) DO NOTHING;
-- DO NOTHING: existing localization configs (tenants that already set their
-- own currency/timezone via the UI) are never overwritten by this migration.

-- ── 2. UddoktaPay payment gateway entry ─────────────────────────────────────
--
-- Credentials are NEVER stored here — only the env-var name is stored so the
-- adapter knows which secret to read at runtime. The actual key is set via
-- `add_secret` in your deployment environment.
--
-- Fields:
--   provider_id          — matches BillingProviderId / PaymentProviderId
--   display_label        — shown in Admin UI and payment link dropdowns
--   enabled              — false until an admin explicitly enables it
--   is_default           — false; admin promotes to default in the UI
--   mode                 — start in sandbox; admin flips to live
--   secret_name          — env var that holds the API key
--   webhook_secret_name  — env var that holds the webhook HMAC secret
--   supported_methods    — local BD payment methods
--   notes                — guidance shown in the configure dialog

INSERT INTO public.payment_gateway_settings (
  provider_id,
  display_label,
  enabled,
  is_default,
  mode,
  secret_name,
  webhook_secret_name,
  webhook_url,
  supported_methods,
  config,
  is_custom,
  notes
)
VALUES (
  'uddoktapay',
  'UddoktaPay',
  false,
  false,
  'sandbox',
  'UDDOKTAPAY_API_KEY',
  'UDDOKTAPAY_WEBHOOK_SECRET',
  NULL,   -- set via Admin UI: /api/public/webhooks/billing/uddoktapay
  ARRAY['bKash', 'Nagad', 'Rocket', 'Upay', 'Card'],
  jsonb_build_object(
    'base_url_env', 'UDDOKTAPAY_API_BASE_URL'
  ),
  false,
  'UddoktaPay — Bangladesh payment gateway (bKash, Nagad, Rocket, Upay, Card). '
  || 'Required env vars: UDDOKTAPAY_API_KEY, UDDOKTAPAY_API_BASE_URL, UDDOKTAPAY_WEBHOOK_SECRET. '
  || 'Webhook: POST /api/public/webhooks/billing/uddoktapay (verify-hash header, HMAC-SHA256). '
  || 'BDT only. Full refunds only. No recurring billing.'
)
ON CONFLICT (provider_id) DO UPDATE
  SET
    display_label       = EXCLUDED.display_label,
    secret_name         = COALESCE(payment_gateway_settings.secret_name,         EXCLUDED.secret_name),
    webhook_secret_name = COALESCE(payment_gateway_settings.webhook_secret_name, EXCLUDED.webhook_secret_name),
    supported_methods   = EXCLUDED.supported_methods,
    config              = EXCLUDED.config,
    notes               = EXCLUDED.notes;
-- ON CONFLICT: display_label, methods and notes are always refreshed.
-- secret_name and webhook_secret_name use COALESCE so an admin's custom
-- secret name is never overwritten by a re-run.
-- enabled / is_default / mode are intentionally NOT touched here.
