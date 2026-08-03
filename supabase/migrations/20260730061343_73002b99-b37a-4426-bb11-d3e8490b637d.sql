-- 1. audit_logs: prevent spoofed school scope
DROP POLICY IF EXISTS "insert own audits" ON public.audit_logs;
CREATE POLICY "insert own audits" ON public.audit_logs
FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND (
    school_id IS NULL AND public.is_super_admin(auth.uid())
    OR school_id IS NOT NULL AND public.is_school_member(auth.uid(), school_id)
  )
);

-- 2. platform_settings: column-level exposure control
REVOKE SELECT ON public.platform_settings FROM anon, authenticated;
GRANT SELECT (
  id, tagline, hero_title, hero_subtitle,
  cta_primary_label, cta_primary_href, cta_secondary_label, cta_secondary_href,
  slides, default_slides, updated_at,
  font_heading, font_body, primary_color, accent_color,
  contact_email, support_phone, footer_text,
  facebook_url, instagram_url, linkedin_url, youtube_url, tiktok_url,
  meta_title, meta_description, logo_url, favicon_url,
  site_domain, whatsapp_number, office_address, business_hours
) ON public.platform_settings TO anon, authenticated;
GRANT ALL ON public.platform_settings TO service_role;

CREATE OR REPLACE FUNCTION public.get_platform_settings_admin()
RETURNS SETOF public.platform_settings
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_super_admin(auth.uid()) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  RETURN QUERY SELECT * FROM public.platform_settings ORDER BY updated_at DESC LIMIT 1;
END;
$$;
REVOKE ALL ON FUNCTION public.get_platform_settings_admin() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_platform_settings_admin() TO authenticated;

-- 3. storage: validate object paths against real schools and approved folders
CREATE OR REPLACE FUNCTION public.school_asset_school_id(_name text)
RETURNS uuid
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE v uuid;
BEGIN
  BEGIN
    v := split_part(_name, '/', 1)::uuid;
  EXCEPTION WHEN others THEN
    RETURN NULL;
  END;
  RETURN v;
END;
$$;

CREATE OR REPLACE FUNCTION public.school_asset_path_ok(_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.school_asset_school_id(_name) IS NOT NULL
     AND split_part(_name, '/', 2) IN (
       'gallery','documents','homework','submissions','staff','branding','logos','news','events','misc'
     )
     AND split_part(_name, '/', 3) <> ''
     AND EXISTS (
       SELECT 1 FROM public.schools s
       WHERE s.id = public.school_asset_school_id(_name)
         AND s.deleted_at IS NULL
     );
$$;
GRANT EXECUTE ON FUNCTION public.school_asset_path_ok(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.school_asset_school_id(text) TO authenticated, service_role;

DROP POLICY IF EXISTS "read school assets" ON storage.objects;
CREATE POLICY "read school assets" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'school-assets'
  AND public.school_asset_path_ok(name)
  AND (
    public.is_super_admin(auth.uid())
    OR public.is_school_staff(auth.uid(), public.school_asset_school_id(name))
  )
);

DROP POLICY IF EXISTS "admins upload school assets" ON storage.objects;
CREATE POLICY "admins upload school assets" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'school-assets'
  AND public.school_asset_path_ok(name)
  AND (
    public.is_super_admin(auth.uid())
    OR public.can_manage_school(auth.uid(), public.school_asset_school_id(name))
  )
);

DROP POLICY IF EXISTS "admins update school assets" ON storage.objects;
CREATE POLICY "admins update school assets" ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'school-assets'
  AND public.school_asset_path_ok(name)
  AND (
    public.is_super_admin(auth.uid())
    OR public.can_manage_school(auth.uid(), public.school_asset_school_id(name))
  )
)
WITH CHECK (
  bucket_id = 'school-assets'
  AND public.school_asset_path_ok(name)
  AND (
    public.is_super_admin(auth.uid())
    OR public.can_manage_school(auth.uid(), public.school_asset_school_id(name))
  )
);

DROP POLICY IF EXISTS "admins delete school assets" ON storage.objects;
CREATE POLICY "admins delete school assets" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'school-assets'
  AND public.school_asset_school_id(name) IS NOT NULL
  AND (
    public.is_super_admin(auth.uid())
    OR public.can_manage_school(auth.uid(), public.school_asset_school_id(name))
  )
);