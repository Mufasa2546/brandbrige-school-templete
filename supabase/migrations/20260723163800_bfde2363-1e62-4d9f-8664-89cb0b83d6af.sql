
-- Extend students with fields required for identity verification during activation
ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS admission_number text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS phone text;

-- Backfill admission_number from existing student_number for legacy rows
UPDATE public.students SET admission_number = student_number WHERE admission_number IS NULL;

-- Unique admission number per school (NULLs allowed for gradual rollout)
CREATE UNIQUE INDEX IF NOT EXISTS students_school_admission_uidx
  ON public.students (school_id, admission_number) WHERE admission_number IS NOT NULL;

-- Extend staff for HR + login linkage
ALTER TABLE public.staff
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS employee_number text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS role_title text,
  ADD COLUMN IF NOT EXISTS staff_type text NOT NULL DEFAULT 'staff';

CREATE UNIQUE INDEX IF NOT EXISTS staff_school_employee_uidx
  ON public.staff (school_id, employee_number) WHERE employee_number IS NOT NULL;

-- Redesign guardians so admin can pre-register parent contacts before the parent signs up
ALTER TABLE public.guardians
  ALTER COLUMN parent_user_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS full_name text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS national_id text;

-- Replace old unique that required parent_user_id (which is now nullable)
ALTER TABLE public.guardians DROP CONSTRAINT IF EXISTS guardians_student_id_parent_user_id_key;
CREATE UNIQUE INDEX IF NOT EXISTS guardians_student_parent_uidx
  ON public.guardians (student_id, parent_user_id) WHERE parent_user_id IS NOT NULL;
