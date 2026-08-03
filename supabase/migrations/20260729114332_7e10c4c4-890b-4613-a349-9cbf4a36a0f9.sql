
CREATE TABLE public.platform_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tagline text,
  hero_title text,
  hero_subtitle text,
  cta_primary_label text,
  cta_primary_href text,
  cta_secondary_label text,
  cta_secondary_href text,
  slides jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.platform_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.platform_settings TO authenticated;
GRANT ALL ON public.platform_settings TO service_role;

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "platform_settings_read_all" ON public.platform_settings FOR SELECT USING (true);
CREATE POLICY "platform_settings_super_admin_write" ON public.platform_settings FOR ALL TO authenticated
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

CREATE TRIGGER platform_settings_set_updated_at BEFORE UPDATE ON public.platform_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.platform_settings (tagline, hero_title, hero_subtitle, cta_primary_label, cta_primary_href, cta_secondary_label, cta_secondary_href, slides)
VALUES (
  'Brandbridge SaaS',
  'The multi-tenant school platform.',
  'Launch a beautiful, secure school website and full management system in minutes. One codebase, unlimited schools, isolated data — every school on its own subdomain or custom domain.',
  'Super Admin sign in',
  '/auth',
  'Book a demo',
  'mailto:hello@brandbridgeweb.site',
  '[]'::jsonb
);
