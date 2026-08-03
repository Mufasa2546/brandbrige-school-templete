
CREATE OR REPLACE FUNCTION public.is_school_staff(_user_id uuid, _school_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND (role = 'super_admin' OR (school_id = _school_id AND role NOT IN ('student','parent','alumni')))
  );
$$;

CREATE OR REPLACE FUNCTION public.has_school_role(_user_id uuid, _school_id uuid, _roles app_role[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND (role = 'super_admin' OR (school_id = _school_id AND role = ANY(_roles)))
  );
$$;
REVOKE EXECUTE ON FUNCTION public.is_school_staff(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_school_role(uuid, uuid, app_role[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_school_staff(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_school_role(uuid, uuid, app_role[]) TO authenticated, service_role;

CREATE TABLE public.academic_years (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name text NOT NULL, start_date date NOT NULL, end_date date NOT NULL,
  is_current boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, name)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.academic_years TO authenticated;
GRANT ALL ON public.academic_years TO service_role;
ALTER TABLE public.academic_years ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read academic_years" ON public.academic_years FOR SELECT TO authenticated
  USING (public.is_school_staff(auth.uid(), school_id));
CREATE POLICY "admins manage academic_years" ON public.academic_years FOR ALL TO authenticated
  USING (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar']::app_role[]))
  WITH CHECK (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar']::app_role[]));
CREATE TRIGGER trg_academic_years_updated BEFORE UPDATE ON public.academic_years FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.terms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  name text NOT NULL, start_date date NOT NULL, end_date date NOT NULL,
  is_current boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.terms TO authenticated;
GRANT ALL ON public.terms TO service_role;
ALTER TABLE public.terms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read terms" ON public.terms FOR SELECT TO authenticated USING (public.is_school_staff(auth.uid(), school_id));
CREATE POLICY "admins manage terms" ON public.terms FOR ALL TO authenticated
  USING (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar']::app_role[]))
  WITH CHECK (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar']::app_role[]));
CREATE TRIGGER trg_terms_updated BEFORE UPDATE ON public.terms FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name text NOT NULL, code text,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subjects TO authenticated;
GRANT ALL ON public.subjects TO service_role;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read subjects" ON public.subjects FOR SELECT TO authenticated USING (public.is_school_staff(auth.uid(), school_id));
CREATE POLICY "admins manage subjects" ON public.subjects FOR ALL TO authenticated
  USING (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar','head_of_department']::app_role[]))
  WITH CHECK (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar','head_of_department']::app_role[]));
CREATE TRIGGER trg_subjects_updated BEFORE UPDATE ON public.subjects FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id uuid REFERENCES public.academic_years(id) ON DELETE SET NULL,
  name text NOT NULL, grade_level text,
  class_teacher_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.classes TO authenticated;
GRANT ALL ON public.classes TO service_role;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read classes" ON public.classes FOR SELECT TO authenticated USING (public.is_school_staff(auth.uid(), school_id));
CREATE POLICY "admins manage classes" ON public.classes FOR ALL TO authenticated
  USING (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar']::app_role[]))
  WITH CHECK (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar']::app_role[]));
CREATE TRIGGER trg_classes_updated BEFORE UPDATE ON public.classes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.teacher_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (teacher_id, subject_id, class_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.teacher_assignments TO authenticated;
GRANT ALL ON public.teacher_assignments TO service_role;
ALTER TABLE public.teacher_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read teacher_assignments" ON public.teacher_assignments FOR SELECT TO authenticated USING (public.is_school_staff(auth.uid(), school_id));
CREATE POLICY "admins manage teacher_assignments" ON public.teacher_assignments FOR ALL TO authenticated
  USING (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar','head_of_department']::app_role[]))
  WITH CHECK (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar','head_of_department']::app_role[]));

CREATE TABLE public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  student_number text NOT NULL,
  first_name text NOT NULL, last_name text NOT NULL,
  date_of_birth date, gender text,
  class_id uuid REFERENCES public.classes(id) ON DELETE SET NULL,
  photo_url text, admitted_on date,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, student_number)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.students TO authenticated;
GRANT ALL ON public.students TO service_role;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_students_updated BEFORE UPDATE ON public.students FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.guardians (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  parent_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  relationship text,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, parent_user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.guardians TO authenticated;
GRANT ALL ON public.guardians TO service_role;
ALTER TABLE public.guardians ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read guardians" ON public.guardians FOR SELECT TO authenticated USING (public.is_school_staff(auth.uid(), school_id));
CREATE POLICY "parent read own guardian rows" ON public.guardians FOR SELECT TO authenticated USING (parent_user_id = auth.uid());
CREATE POLICY "admins manage guardians" ON public.guardians FOR ALL TO authenticated
  USING (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar','admissions_officer']::app_role[]))
  WITH CHECK (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar','admissions_officer']::app_role[]));

-- Now students policies (can reference guardians)
CREATE POLICY "staff read students" ON public.students FOR SELECT TO authenticated USING (public.is_school_staff(auth.uid(), school_id));
CREATE POLICY "student read self" ON public.students FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "parent read children" ON public.students FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.guardians g WHERE g.student_id = students.id AND g.parent_user_id = auth.uid()));
CREATE POLICY "admins manage students" ON public.students FOR ALL TO authenticated
  USING (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar','admissions_officer']::app_role[]))
  WITH CHECK (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar','admissions_officer']::app_role[]));

CREATE TABLE public.attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  class_id uuid REFERENCES public.classes(id) ON DELETE SET NULL,
  date date NOT NULL,
  status text NOT NULL DEFAULT 'present',
  note text,
  marked_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.attendance TO authenticated;
GRANT ALL ON public.attendance TO service_role;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read attendance" ON public.attendance FOR SELECT TO authenticated USING (public.is_school_staff(auth.uid(), school_id));
CREATE POLICY "student read own attendance" ON public.attendance FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.students s WHERE s.id = attendance.student_id AND s.user_id = auth.uid()));
CREATE POLICY "parent read child attendance" ON public.attendance FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.guardians g WHERE g.student_id = attendance.student_id AND g.parent_user_id = auth.uid()));
CREATE POLICY "admins manage attendance" ON public.attendance FOR ALL TO authenticated
  USING (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar']::app_role[]))
  WITH CHECK (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar']::app_role[]));
CREATE POLICY "class teacher inserts attendance" ON public.attendance FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.classes c WHERE c.id = attendance.class_id AND c.class_teacher_id = auth.uid()));
CREATE POLICY "class teacher updates attendance" ON public.attendance FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.classes c WHERE c.id = attendance.class_id AND c.class_teacher_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.classes c WHERE c.id = attendance.class_id AND c.class_teacher_id = auth.uid()));
CREATE TRIGGER trg_attendance_updated BEFORE UPDATE ON public.attendance FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  term_id uuid REFERENCES public.terms(id) ON DELETE SET NULL,
  name text NOT NULL,
  kind text NOT NULL DEFAULT 'test',
  max_score numeric NOT NULL DEFAULT 100,
  weight numeric NOT NULL DEFAULT 1,
  date date,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.assessments TO authenticated;
GRANT ALL ON public.assessments TO service_role;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read assessments" ON public.assessments FOR SELECT TO authenticated USING (public.is_school_staff(auth.uid(), school_id));
CREATE POLICY "admins manage assessments" ON public.assessments FOR ALL TO authenticated
  USING (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar','head_of_department']::app_role[]))
  WITH CHECK (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar','head_of_department']::app_role[]));
CREATE POLICY "assigned teacher manages assessments" ON public.assessments FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.teacher_assignments ta WHERE ta.class_id = assessments.class_id AND ta.subject_id = assessments.subject_id AND ta.teacher_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.teacher_assignments ta WHERE ta.class_id = assessments.class_id AND ta.subject_id = assessments.subject_id AND ta.teacher_id = auth.uid()));
CREATE TRIGGER trg_assessments_updated BEFORE UPDATE ON public.assessments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.marks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  assessment_id uuid NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  score numeric, remark text,
  entered_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (assessment_id, student_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.marks TO authenticated;
GRANT ALL ON public.marks TO service_role;
ALTER TABLE public.marks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read marks" ON public.marks FOR SELECT TO authenticated USING (public.is_school_staff(auth.uid(), school_id));
CREATE POLICY "student read own marks" ON public.marks FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.students s WHERE s.id = marks.student_id AND s.user_id = auth.uid()));
CREATE POLICY "parent read child marks" ON public.marks FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.guardians g WHERE g.student_id = marks.student_id AND g.parent_user_id = auth.uid()));
CREATE POLICY "admins manage marks" ON public.marks FOR ALL TO authenticated
  USING (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar']::app_role[]))
  WITH CHECK (public.has_school_role(auth.uid(), school_id, ARRAY['school_admin','principal','deputy_principal','registrar']::app_role[]));
CREATE POLICY "assigned teacher enters marks" ON public.marks FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.assessments a JOIN public.teacher_assignments ta ON ta.class_id = a.class_id AND ta.subject_id = a.subject_id WHERE a.id = marks.assessment_id AND ta.teacher_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.assessments a JOIN public.teacher_assignments ta ON ta.class_id = a.class_id AND ta.subject_id = a.subject_id WHERE a.id = marks.assessment_id AND ta.teacher_id = auth.uid()));
CREATE TRIGGER trg_marks_updated BEFORE UPDATE ON public.marks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_students_class ON public.students(class_id);
CREATE INDEX idx_students_school ON public.students(school_id);
CREATE INDEX idx_attendance_student_date ON public.attendance(student_id, date DESC);
CREATE INDEX idx_marks_student ON public.marks(student_id);
CREATE INDEX idx_marks_assessment ON public.marks(assessment_id);
CREATE INDEX idx_assessments_class_subject ON public.assessments(class_id, subject_id);
CREATE INDEX idx_teacher_assignments_teacher ON public.teacher_assignments(teacher_id);
