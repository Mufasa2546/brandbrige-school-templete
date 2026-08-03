
-- Schools extensions
ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS admission_status text NOT NULL DEFAULT 'open',
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT 'Africa/Harare',
  ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'en',
  ADD COLUMN IF NOT EXISTS headmaster_name text,
  ADD COLUMN IF NOT EXISTS academic_calendar_url text;

-- Domain management extensions
ALTER TABLE public.school_domains
  ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'primary',
  ADD COLUMN IF NOT EXISTS verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS ssl_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS force_https boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS redirect_to_primary boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS dns_txt_token text NOT NULL DEFAULT ('bb-verify-' || substr(md5(random()::text || clock_timestamp()::text), 1, 24)),
  ADD COLUMN IF NOT EXISTS notes text;

-- Only one primary domain per school
CREATE UNIQUE INDEX IF NOT EXISTS school_domains_one_primary
  ON public.school_domains(school_id)
  WHERE is_primary = true;
