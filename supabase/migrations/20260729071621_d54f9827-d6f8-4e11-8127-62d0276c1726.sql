ALTER TABLE public.school_domains
  ADD COLUMN IF NOT EXISTS ssl_checked_at timestamptz,
  ADD COLUMN IF NOT EXISTS ssl_last_error text;