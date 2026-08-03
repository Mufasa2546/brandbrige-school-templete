
-- ========== ENUMS ==========
CREATE TYPE public.app_role AS ENUM ('super_admin', 'school_admin', 'school_editor');
CREATE TYPE public.school_status AS ENUM ('active', 'suspended', 'pending');
CREATE TYPE public.subscription_tier AS ENUM ('bronze', 'silver', 'gold', 'enterprise');
CREATE TYPE public.curriculum_type AS ENUM ('zimsec', 'cambridge', 'ib', 'other');
CREATE TYPE public.school_type AS ENUM ('primary', 'secondary', 'college', 'combined', 'private');

-- ========== HELPER: updated_at trigger ==========
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- ========== SCHOOLS ==========
CREATE TABLE public.schools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_name TEXT,
  motto TEXT,
  logo_url TEXT,
  favicon_url TEXT,
  primary_color TEXT NOT NULL DEFAULT '#0b2340',
  secondary_color TEXT NOT NULL DEFAULT '#8b0e2f',
  accent_color TEXT NOT NULL DEFAULT '#c8a24b',
  font_heading TEXT DEFAULT 'Cormorant Garamond',
  font_body TEXT DEFAULT 'Inter',
  address TEXT,
  phone TEXT,
  whatsapp TEXT,
  email TEXT,
  website TEXT,
  principal_name TEXT,
  principal_message TEXT,
  principal_photo_url TEXT,
  vice_principal_name TEXT,
  history TEXT,
  mission TEXT,
  vision TEXT,
  values_list TEXT[],
  curriculum public.curriculum_type DEFAULT 'zimsec',
  school_type public.school_type DEFAULT 'secondary',
  opening_hours TEXT,
  maps_url TEXT,
  hero_images TEXT[] DEFAULT '{}',
  gallery_preview TEXT[] DEFAULT '{}',
  facebook_url TEXT,
  instagram_url TEXT,
  linkedin_url TEXT,
  youtube_url TEXT,
  tiktok_url TEXT,
  meta_title TEXT,
  meta_description TEXT,
  meta_keywords TEXT,
  status public.school_status NOT NULL DEFAULT 'active',
  subscription_tier public.subscription_tier NOT NULL DEFAULT 'bronze',
  established_year INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.schools TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.schools TO authenticated;
GRANT ALL ON public.schools TO service_role;
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_schools_updated BEFORE UPDATE ON public.schools FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ========== SCHOOL_DOMAINS ==========
CREATE TABLE public.school_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  domain TEXT NOT NULL UNIQUE,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON public.school_domains(school_id);
GRANT SELECT ON public.school_domains TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.school_domains TO authenticated;
GRANT ALL ON public.school_domains TO service_role;
ALTER TABLE public.school_domains ENABLE ROW LEVEL SECURITY;

-- ========== USER_ROLES ==========
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, school_id, role)
);
CREATE INDEX ON public.user_roles(user_id);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- ========== PROFILES ==========
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ========== SECURITY DEFINER helpers ==========
CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = 'super_admin');
$$;

CREATE OR REPLACE FUNCTION public.can_manage_school(_user_id UUID, _school_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND (role = 'super_admin' OR (school_id = _school_id AND role IN ('school_admin','school_editor')))
  );
$$;

-- ========== DEPARTMENTS ==========
CREATE TABLE public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON public.departments(school_id);
GRANT SELECT ON public.departments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.departments TO authenticated;
GRANT ALL ON public.departments TO service_role;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_departments_updated BEFORE UPDATE ON public.departments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ========== STAFF ==========
CREATE TABLE public.staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  title TEXT,
  bio TEXT,
  photo_url TEXT,
  email TEXT,
  is_leadership BOOLEAN DEFAULT false,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON public.staff(school_id);
GRANT SELECT ON public.staff TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.staff TO authenticated;
GRANT ALL ON public.staff TO service_role;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_staff_updated BEFORE UPDATE ON public.staff FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ========== NEWS ==========
CREATE TABLE public.news (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  excerpt TEXT,
  body TEXT,
  cover_image_url TEXT,
  published BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, slug)
);
CREATE INDEX ON public.news(school_id, published_at DESC);
GRANT SELECT ON public.news TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news TO authenticated;
GRANT ALL ON public.news TO service_role;
ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_news_updated BEFORE UPDATE ON public.news FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ========== EVENTS ==========
CREATE TABLE public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  cover_image_url TEXT,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON public.events(school_id, starts_at);
GRANT SELECT ON public.events TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO authenticated;
GRANT ALL ON public.events TO service_role;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_events_updated BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ========== GALLERY ==========
CREATE TABLE public.gallery_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  caption TEXT,
  category TEXT,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON public.gallery_images(school_id);
GRANT SELECT ON public.gallery_images TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gallery_images TO authenticated;
GRANT ALL ON public.gallery_images TO service_role;
ALTER TABLE public.gallery_images ENABLE ROW LEVEL SECURITY;

-- ========== DOCUMENTS ==========
CREATE TABLE public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  file_url TEXT NOT NULL,
  file_size_kb INT,
  category TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON public.documents(school_id);
GRANT SELECT ON public.documents TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.documents TO authenticated;
GRANT ALL ON public.documents TO service_role;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

-- ========== TESTIMONIALS ==========
CREATE TABLE public.testimonials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  author TEXT NOT NULL,
  role TEXT,
  quote TEXT NOT NULL,
  photo_url TEXT,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON public.testimonials(school_id);
GRANT SELECT ON public.testimonials TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.testimonials TO authenticated;
GRANT ALL ON public.testimonials TO service_role;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;

-- ========== ANNOUNCEMENTS ==========
CREATE TABLE public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  link_url TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON public.announcements(school_id);
GRANT SELECT ON public.announcements TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.announcements TO authenticated;
GRANT ALL ON public.announcements TO service_role;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

-- ========== PAGES ==========
CREATE TABLE public.pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  meta_description TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, slug)
);
GRANT SELECT ON public.pages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pages TO authenticated;
GRANT ALL ON public.pages TO service_role;
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_pages_updated BEFORE UPDATE ON public.pages FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ========== SUBSCRIPTION PLANS ==========
CREATE TABLE public.subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tier public.subscription_tier NOT NULL UNIQUE,
  name TEXT NOT NULL,
  price_monthly NUMERIC(10,2),
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  max_pages INT,
  max_staff INT,
  max_storage_mb INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.subscription_plans TO anon;
GRANT SELECT ON public.subscription_plans TO authenticated;
GRANT ALL ON public.subscription_plans TO service_role;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_plans_updated BEFORE UPDATE ON public.subscription_plans FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ========== AUDIT LOGS ==========
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  school_id UUID REFERENCES public.schools(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity TEXT,
  entity_id UUID,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON public.audit_logs(school_id, created_at DESC);
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ========== RLS POLICIES ==========
-- Schools: public read active, super_admin all, school_admin update own
CREATE POLICY "public read active schools" ON public.schools FOR SELECT TO anon, authenticated USING (status = 'active' OR public.can_manage_school(auth.uid(), id));
CREATE POLICY "super_admin all schools" ON public.schools FOR ALL TO authenticated USING (public.is_super_admin(auth.uid())) WITH CHECK (public.is_super_admin(auth.uid()));
CREATE POLICY "school_admin update own school" ON public.schools FOR UPDATE TO authenticated USING (public.can_manage_school(auth.uid(), id)) WITH CHECK (public.can_manage_school(auth.uid(), id));

-- School domains
CREATE POLICY "public read domains" ON public.school_domains FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "super_admin manage domains" ON public.school_domains FOR ALL TO authenticated USING (public.is_super_admin(auth.uid())) WITH CHECK (public.is_super_admin(auth.uid()));

-- User roles: users read own, super_admin manage
CREATE POLICY "read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_super_admin(auth.uid()));
CREATE POLICY "super_admin manage roles" ON public.user_roles FOR ALL TO authenticated USING (public.is_super_admin(auth.uid())) WITH CHECK (public.is_super_admin(auth.uid()));

-- Profiles: read own, update own
CREATE POLICY "read own profile" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid() OR public.is_super_admin(auth.uid()));
CREATE POLICY "insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Generic tenant content policies (public read + school_admin manage)
-- Macro: for each of departments, staff, news, events, gallery_images, documents, testimonials, announcements, pages
DO $$
DECLARE t TEXT;
BEGIN
  FOR t IN SELECT unnest(ARRAY['departments','staff','news','events','gallery_images','documents','testimonials','announcements','pages'])
  LOOP
    EXECUTE format('CREATE POLICY "public read %I" ON public.%I FOR SELECT TO anon, authenticated USING (true)', t, t);
    EXECUTE format('CREATE POLICY "admin manage %I" ON public.%I FOR ALL TO authenticated USING (public.can_manage_school(auth.uid(), school_id)) WITH CHECK (public.can_manage_school(auth.uid(), school_id))', t, t);
  END LOOP;
END $$;

-- Audit logs
CREATE POLICY "read school audits" ON public.audit_logs FOR SELECT TO authenticated USING (public.can_manage_school(auth.uid(), school_id) OR public.is_super_admin(auth.uid()));
CREATE POLICY "insert own audits" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- ========== PROFILE AUTO-CREATE ==========
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email));
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ========== SEED: Subscription plans ==========
INSERT INTO public.subscription_plans (tier, name, price_monthly, features, max_pages, max_staff, max_storage_mb) VALUES
('bronze','Bronze', 29.00, '["Public website","Up to 5 pages","News & events","Basic support"]'::jsonb, 5, 20, 500),
('silver','Silver', 59.00, '["Everything in Bronze","Full page suite","Gallery & downloads","Custom domain"]'::jsonb, 20, 100, 2000),
('gold','Gold', 129.00, '["Everything in Silver","SEO tools","Priority support","Analytics"]'::jsonb, 50, 500, 10000),
('enterprise','Enterprise', 299.00, '["Everything in Gold","Multiple domains","Portals-ready","Dedicated support"]'::jsonb, NULL, NULL, NULL);

-- ========== SEED: Riverside Academy ==========
INSERT INTO public.schools (
  slug, name, short_name, motto, primary_color, secondary_color, accent_color,
  address, phone, whatsapp, email, website, principal_name, principal_message,
  vice_principal_name, history, mission, vision, values_list, curriculum, school_type,
  opening_hours, hero_images, meta_title, meta_description, status, subscription_tier, established_year
) VALUES (
  'riverside',
  'Riverside Academy',
  'Riverside',
  'Sapientia et Virtus',
  '#0b2340', '#8b0e2f', '#c8a24b',
  '14 Chancellor Avenue, Mount Pleasant, Harare, Zimbabwe',
  '+263 242 123 456',
  '+263 77 123 4567',
  'info@riverside.ac.zw',
  'https://riverside.ac.zw',
  'Dr. Tendai Moyo',
  'Welcome to Riverside Academy. For over six decades we have nurtured young minds into confident, principled leaders. Our commitment is to academic excellence balanced with character, service, and creativity.',
  'Mrs. Chiedza Ndlovu',
  'Founded in 1962 by a group of educators committed to bringing rigorous, values-led education to Harare, Riverside Academy has grown into one of Zimbabwe''s most respected secondary schools.',
  'To develop scholars of intellect, integrity, and initiative who serve their communities and the world.',
  'A community where every learner discovers their fullest potential and pursues excellence with humility.',
  ARRAY['Excellence','Integrity','Service','Curiosity','Respect'],
  'zimsec',
  'secondary',
  'Mon–Fri, 07:30 – 16:30',
  ARRAY[]::TEXT[],
  'Riverside Academy — A tradition of excellence since 1962',
  'Riverside Academy is a leading ZIMSEC secondary school in Harare, offering rigorous academics, sport, and character formation since 1962.',
  'active',
  'gold',
  1962
);
