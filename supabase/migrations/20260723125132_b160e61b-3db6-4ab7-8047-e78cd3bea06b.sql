
ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS hero_video_url text,
  ADD COLUMN IF NOT EXISTS hero_mode text NOT NULL DEFAULT 'image',
  ADD COLUMN IF NOT EXISTS announcement_text text,
  ADD COLUMN IF NOT EXISTS announcement_link text,
  ADD COLUMN IF NOT EXISTS announcement_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS hero_cta_primary_label text NOT NULL DEFAULT 'Apply Now',
  ADD COLUMN IF NOT EXISTS hero_cta_primary_href text NOT NULL DEFAULT '/admissions',
  ADD COLUMN IF NOT EXISTS hero_cta_secondary_label text NOT NULL DEFAULT 'Book a Tour',
  ADD COLUMN IF NOT EXISTS hero_cta_secondary_href text NOT NULL DEFAULT '/contact',
  ADD COLUMN IF NOT EXISTS stats jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Constrain hero_mode to known values
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'schools_hero_mode_check'
  ) THEN
    ALTER TABLE public.schools
      ADD CONSTRAINT schools_hero_mode_check CHECK (hero_mode IN ('image','video'));
  END IF;
END $$;

-- Seed defaults for the Riverside demo school so the new hero looks polished immediately
UPDATE public.schools
SET
  announcement_enabled = true,
  announcement_text = 'Admissions open for the 2026 academic year — book a tour to visit campus.',
  announcement_link = '/admissions',
  stats = '[
    {"value":"62","suffix":"+","label":"Years of tradition"},
    {"value":"98","suffix":"%","label":"University acceptance"},
    {"value":"1200","suffix":"","label":"Students"},
    {"value":"80","suffix":"","label":"Teachers"},
    {"value":"40","suffix":"+","label":"Clubs & societies"},
    {"value":"12","suffix":"","label":"Sports codes"}
  ]'::jsonb
WHERE slug = 'riverside';
