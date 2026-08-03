
-- Remove the security-definer view approach
DROP VIEW IF EXISTS public.staff_public;

-- Restore an anon-safe read policy (rows in active schools)
DROP POLICY IF EXISTS "public read staff safe" ON public.staff;
CREATE POLICY "public read staff safe" ON public.staff
FOR SELECT TO anon, authenticated
USING (
  EXISTS (SELECT 1 FROM public.schools sc WHERE sc.id = staff.school_id AND sc.status = 'active')
);

-- Restrict sensitive columns from anon via column-level privileges
REVOKE SELECT ON public.staff FROM anon;
GRANT SELECT (
  id, school_id, department_id, name, title, bio, photo_url,
  is_leadership, sort_order, role_title, staff_type, created_at, updated_at
) ON public.staff TO anon;
