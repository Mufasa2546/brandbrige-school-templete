-- 1. school_domains: remove public read, add staff read, safe resolver
DROP POLICY IF EXISTS "public read domains" ON public.school_domains;

CREATE POLICY "school staff read domains"
  ON public.school_domains FOR SELECT TO authenticated
  USING (public.is_super_admin(auth.uid()) OR public.is_school_staff(auth.uid(), school_id));

CREATE OR REPLACE FUNCTION public.resolve_domain_school(_domain text)
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT sd.school_id
  FROM public.school_domains sd
  JOIN public.schools s ON s.id = sd.school_id
  WHERE lower(sd.domain) = lower(_domain)
    AND s.status = 'active'
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.resolve_domain_school(text) TO anon, authenticated, service_role;

-- 2. events / news: only published rows, only active schools
DROP POLICY IF EXISTS "public read events" ON public.events;
CREATE POLICY "public read events" ON public.events FOR SELECT TO anon, authenticated
  USING (published = true AND EXISTS (SELECT 1 FROM public.schools s WHERE s.id = events.school_id AND s.status = 'active'));

DROP POLICY IF EXISTS "public read news" ON public.news;
CREATE POLICY "public read news" ON public.news FOR SELECT TO anon, authenticated
  USING (published = true AND EXISTS (SELECT 1 FROM public.schools s WHERE s.id = news.school_id AND s.status = 'active'));

-- 3. other public content tables: active school scope
DROP POLICY IF EXISTS "public read documents" ON public.documents;
CREATE POLICY "public read documents" ON public.documents FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.schools s WHERE s.id = documents.school_id AND s.status = 'active'));

DROP POLICY IF EXISTS "public read pages" ON public.pages;
CREATE POLICY "public read pages" ON public.pages FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.schools s WHERE s.id = pages.school_id AND s.status = 'active'));

DROP POLICY IF EXISTS "public read announcements" ON public.announcements;
CREATE POLICY "public read announcements" ON public.announcements FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.schools s WHERE s.id = announcements.school_id AND s.status = 'active'));

DROP POLICY IF EXISTS "public read testimonials" ON public.testimonials;
CREATE POLICY "public read testimonials" ON public.testimonials FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.schools s WHERE s.id = testimonials.school_id AND s.status = 'active'));

DROP POLICY IF EXISTS "public read gallery_images" ON public.gallery_images;
CREATE POLICY "public read gallery_images" ON public.gallery_images FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.schools s WHERE s.id = gallery_images.school_id AND s.status = 'active'));

DROP POLICY IF EXISTS "public read departments" ON public.departments;
CREATE POLICY "public read departments" ON public.departments FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.schools s WHERE s.id = departments.school_id AND s.status = 'active'));