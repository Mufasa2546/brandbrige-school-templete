
-- Extend schools with wizard fields
ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS subdomain text UNIQUE,
  ADD COLUMN IF NOT EXISTS ownership text NOT NULL DEFAULT 'private' CHECK (ownership IN ('government','private','trust','mission','other')),
  ADD COLUMN IF NOT EXISTS year_founded integer,
  ADD COLUMN IF NOT EXISTS registration_number text,
  ADD COLUMN IF NOT EXISTS country text DEFAULT 'Zimbabwe',
  ADD COLUMN IF NOT EXISTS province text,
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS gps_lat numeric(9,6),
  ADD COLUMN IF NOT EXISTS gps_lng numeric(9,6),
  ADD COLUMN IF NOT EXISTS login_bg_url text,
  ADD COLUMN IF NOT EXISTS dark_mode_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS terms_per_year integer NOT NULL DEFAULT 3,
  ADD COLUMN IF NOT EXISTS grades_offered text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS streams text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS subscription_plan_id uuid REFERENCES public.subscription_plans(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS modules_enabled jsonb NOT NULL DEFAULT '{
    "admissions": true, "finance": true, "library": true, "transport": true,
    "medical": true, "hostel": false, "online_learning": true, "homework": true,
    "assignments": true, "results": true, "attendance": true, "events": true,
    "news": true, "gallery": true, "downloads": true, "messaging": true,
    "sms": false, "email": true, "ai_assistant": false, "alumni": true, "donations": false
  }'::jsonb;

-- Seed / upsert plans
INSERT INTO public.subscription_plans (tier, name, price_monthly, features, max_pages, max_staff, max_storage_mb)
VALUES
  ('bronze', 'Starter', 49, '["Public website","Basic CMS","Up to 200 students"]'::jsonb, 20, 25, 1024),
  ('silver', 'Professional', 149, '["Everything in Starter","All portals","Homework & attendance","Up to 1500 students"]'::jsonb, 100, 150, 10240),
  ('gold', 'Enterprise', 349, '["Everything in Professional","Custom domain","All modules","Priority support","Unlimited users"]'::jsonb, 999, 9999, 102400)
ON CONFLICT (tier) DO UPDATE SET name = EXCLUDED.name, price_monthly = EXCLUDED.price_monthly, features = EXCLUDED.features;
