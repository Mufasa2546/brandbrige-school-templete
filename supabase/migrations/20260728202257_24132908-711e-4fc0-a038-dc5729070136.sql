
-- 1. Storage: scope reads by school path
DROP POLICY IF EXISTS "read school assets" ON storage.objects;
CREATE POLICY "read school assets" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'school-assets'
  AND (
    public.is_super_admin(auth.uid())
    OR public.is_school_staff(auth.uid(), (split_part(name, '/', 1))::uuid)
  )
);

-- 2. Staff: remove public read of full row; add school-scoped authenticated read
DROP POLICY IF EXISTS "public read staff" ON public.staff;

CREATE POLICY "staff read own school" ON public.staff
FOR SELECT TO authenticated
USING (
  public.is_super_admin(auth.uid())
  OR public.is_school_staff(auth.uid(), school_id)
  OR user_id = auth.uid()
);

-- 3. Public-safe staff view (no email/phone)
CREATE OR REPLACE VIEW public.staff_public
WITH (security_invoker = false) AS
SELECT
  s.id,
  s.school_id,
  s.department_id,
  s.name,
  s.title,
  s.bio,
  s.photo_url,
  s.is_leadership,
  s.sort_order,
  s.role_title,
  s.staff_type,
  s.created_at,
  s.updated_at
FROM public.staff s
JOIN public.schools sc ON sc.id = s.school_id
WHERE sc.status = 'active';

GRANT SELECT ON public.staff_public TO anon, authenticated;
