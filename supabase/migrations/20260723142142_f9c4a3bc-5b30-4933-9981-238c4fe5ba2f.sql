
-- 1. Extend role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'principal';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'deputy_principal';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'registrar';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'finance_officer';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'accounts_clerk';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'admissions_officer';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'teacher';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'class_teacher';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'head_of_department';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'librarian';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'sports_director';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'hostel_master';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'clinic_nurse';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'guidance_counsellor';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'parent';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'student';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'alumni';
