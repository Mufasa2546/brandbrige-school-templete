-- Shared school-membership helper (any role attached to the school, or super admin)
CREATE OR REPLACE FUNCTION public.is_school_member(_user_id uuid, _school_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND (role = 'super_admin' OR school_id = _school_id)
  );
$$;

DROP POLICY IF EXISTS "school members read library_books" ON public.library_books;
CREATE POLICY "school members read library_books"
ON public.library_books FOR SELECT TO authenticated
USING (public.is_school_member(auth.uid(), school_id));

DROP POLICY IF EXISTS "school members read timetable_slots" ON public.timetable_slots;
CREATE POLICY "school members read timetable_slots"
ON public.timetable_slots FOR SELECT TO authenticated
USING (public.is_school_member(auth.uid(), school_id));

-- Validate public enquiry submissions instead of allowing anything
DROP POLICY IF EXISTS "Anyone can submit an enquiry" ON public.platform_leads;
CREATE POLICY "Anyone can submit an enquiry"
ON public.platform_leads FOR INSERT TO anon, authenticated
WITH CHECK (
  kind IN ('demo','package')
  AND status = 'new'
  AND admin_notes IS NULL
  AND length(btrim(full_name)) BETWEEN 2 AND 120
  AND length(email) <= 255
  AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  AND (school_name IS NULL OR length(school_name) <= 160)
  AND (position IS NULL OR length(position) <= 120)
  AND (phone IS NULL OR length(phone) <= 40)
  AND (whatsapp IS NULL OR length(whatsapp) <= 40)
  AND (city IS NULL OR length(city) <= 120)
  AND (package IS NULL OR length(package) <= 160)
  AND (preferred_time IS NULL OR length(preferred_time) <= 40)
  AND (message IS NULL OR length(message) <= 2000)
  AND (student_count IS NULL OR (student_count >= 0 AND student_count <= 100000))
);
