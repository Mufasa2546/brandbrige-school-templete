
-- HOMEWORK
CREATE TABLE public.homework (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES auth.users(id),
  title TEXT NOT NULL,
  instructions TEXT,
  due_date DATE,
  attachment_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_homework_class ON public.homework(class_id);
CREATE INDEX idx_homework_school ON public.homework(school_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.homework TO authenticated;
GRANT ALL ON public.homework TO service_role;
ALTER TABLE public.homework ENABLE ROW LEVEL SECURITY;

-- Teachers assigned to the class+subject can manage homework
CREATE POLICY "teacher manage homework" ON public.homework
  FOR ALL TO authenticated
  USING (
    public.is_super_admin(auth.uid())
    OR public.can_manage_school(auth.uid(), school_id)
    OR EXISTS (
      SELECT 1 FROM public.teacher_assignments ta
      WHERE ta.class_id = homework.class_id
        AND ta.subject_id = homework.subject_id
        AND ta.teacher_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_super_admin(auth.uid())
    OR public.can_manage_school(auth.uid(), school_id)
    OR (
      teacher_id = auth.uid() AND EXISTS (
        SELECT 1 FROM public.teacher_assignments ta
        WHERE ta.class_id = homework.class_id
          AND ta.subject_id = homework.subject_id
          AND ta.teacher_id = auth.uid()
      )
    )
  );

-- School staff can view homework in their school
CREATE POLICY "staff read homework" ON public.homework
  FOR SELECT TO authenticated
  USING (public.is_school_staff(auth.uid(), school_id));

-- Students can view homework for their class
CREATE POLICY "student read homework" ON public.homework
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.students st
    WHERE st.user_id = auth.uid() AND st.class_id = homework.class_id
  ));

-- Parents can view homework for their children's classes
CREATE POLICY "parent read homework" ON public.homework
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.guardians g
    JOIN public.students st ON st.id = g.student_id
    WHERE g.parent_user_id = auth.uid() AND st.class_id = homework.class_id
  ));

CREATE TRIGGER homework_set_updated_at BEFORE UPDATE ON public.homework
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- SUBMISSIONS
CREATE TABLE public.homework_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  homework_id UUID NOT NULL REFERENCES public.homework(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  note TEXT,
  attachment_path TEXT,
  status TEXT NOT NULL DEFAULT 'submitted',
  score NUMERIC,
  feedback TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  graded_by UUID REFERENCES auth.users(id),
  graded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(homework_id, student_id)
);
CREATE INDEX idx_sub_homework ON public.homework_submissions(homework_id);
CREATE INDEX idx_sub_student ON public.homework_submissions(student_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.homework_submissions TO authenticated;
GRANT ALL ON public.homework_submissions TO service_role;
ALTER TABLE public.homework_submissions ENABLE ROW LEVEL SECURITY;

-- Students manage their own submissions
CREATE POLICY "student own submissions" ON public.homework_submissions
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.students st WHERE st.id = homework_submissions.student_id AND st.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.students st WHERE st.id = homework_submissions.student_id AND st.user_id = auth.uid()));

-- Parents read submissions for their children
CREATE POLICY "parent read submissions" ON public.homework_submissions
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.guardians g WHERE g.parent_user_id = auth.uid() AND g.student_id = homework_submissions.student_id
  ));

-- Teachers who own the homework can read + grade submissions
CREATE POLICY "teacher read submissions" ON public.homework_submissions
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.homework h
    WHERE h.id = homework_submissions.homework_id
      AND (
        h.teacher_id = auth.uid()
        OR public.is_super_admin(auth.uid())
        OR public.can_manage_school(auth.uid(), h.school_id)
        OR EXISTS (
          SELECT 1 FROM public.teacher_assignments ta
          WHERE ta.class_id = h.class_id AND ta.subject_id = h.subject_id AND ta.teacher_id = auth.uid()
        )
      )
  ));

CREATE POLICY "teacher grade submissions" ON public.homework_submissions
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.homework h
    WHERE h.id = homework_submissions.homework_id
      AND (
        h.teacher_id = auth.uid()
        OR public.is_super_admin(auth.uid())
        OR public.can_manage_school(auth.uid(), h.school_id)
        OR EXISTS (
          SELECT 1 FROM public.teacher_assignments ta
          WHERE ta.class_id = h.class_id AND ta.subject_id = h.subject_id AND ta.teacher_id = auth.uid()
        )
      )
  ));

CREATE TRIGGER submissions_set_updated_at BEFORE UPDATE ON public.homework_submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
