CREATE TABLE public.platform_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL DEFAULT 'demo',
  full_name text NOT NULL,
  school_name text,
  position text,
  phone text,
  whatsapp text,
  email text NOT NULL,
  student_count integer,
  city text,
  preferred_date date,
  preferred_time text,
  package text,
  message text,
  status text NOT NULL DEFAULT 'new',
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT INSERT ON public.platform_leads TO anon;
GRANT INSERT ON public.platform_leads TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.platform_leads TO authenticated;
GRANT ALL ON public.platform_leads TO service_role;

ALTER TABLE public.platform_leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit an enquiry"
  ON public.platform_leads FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Super admins can read enquiries"
  ON public.platform_leads FOR SELECT TO authenticated
  USING (public.is_super_admin(auth.uid()));

CREATE POLICY "Super admins can update enquiries"
  ON public.platform_leads FOR UPDATE TO authenticated
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

CREATE POLICY "Super admins can delete enquiries"
  ON public.platform_leads FOR DELETE TO authenticated
  USING (public.is_super_admin(auth.uid()));

CREATE TRIGGER platform_leads_set_updated_at
  BEFORE UPDATE ON public.platform_leads
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS whatsapp_number text,
  ADD COLUMN IF NOT EXISTS office_address text,
  ADD COLUMN IF NOT EXISTS business_hours text;