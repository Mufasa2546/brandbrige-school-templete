import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";
import { DashboardHeader, QuickLink, SectionCard, StatCard } from "@/components/portal/DashboardKit";
import { BookOpen, ClipboardCheck, GraduationCap, MessageSquare, School, Users } from "lucide-react";

export const Route = createFileRoute("/_authenticated/portal/teacher")({
  component: TeacherDashboard,
});

function TeacherDashboard() {
  const s = useSchool();
  const [stats, setStats] = useState({ classes: 0, students: 0, homework: 0, toGrade: 0 });
  const [assignments, setAssignments] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const { data: staff } = await supabase.from("staff").select("id").eq("user_id", u.user.id).eq("school_id", s.id).maybeSingle();
      if (!staff) return;
      const { data: assigns } = await supabase
        .from("teacher_assignments")
        .select("id, class_id, subject_id, classes(name), subjects(name)")
        .eq("school_id", s.id)
        .eq("teacher_id", staff.id);
      setAssignments(assigns ?? []);
      const classIds = Array.from(new Set((assigns ?? []).map((a: any) => a.class_id).filter(Boolean)));
      const [students, hw, subs] = await Promise.all([
        classIds.length ? supabase.from("students").select("id", { count: "exact", head: true }).eq("school_id", s.id).in("class_id", classIds) : Promise.resolve({ count: 0 } as any),
        supabase.from("homework").select("id", { count: "exact", head: true }).eq("school_id", s.id).eq("teacher_id", staff.id),
        supabase.from("homework_submissions").select("id, homework:homework_id!inner(school_id)", { count: "exact", head: true }).eq("homework.school_id", s.id).eq("status", "submitted"),
      ]);
      setStats({
        classes: new Set((assigns ?? []).map((a: any) => a.class_id)).size,
        students: students.count ?? 0,
        homework: hw.count ?? 0,
        toGrade: subs.count ?? 0,
      });
    })();
  }, [s.id]);

  return (
    <div className="space-y-6">
      <DashboardHeader eyebrow="Teacher portal" title="Teaching dashboard" subtitle="Your classes, homework and grading in one place." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Classes" value={stats.classes} />
        <StatCard label="Students" value={stats.students} />
        <StatCard label="Homework posted" value={stats.homework} />
        <StatCard label="To grade" value={stats.toGrade} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SectionCard
            title="My assignments"
            action={<Link to="/portal/teach" className="text-xs uppercase tracking-widest text-accent hover:underline">Open</Link>}
          >
            {assignments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No classes assigned yet. Contact your administrator.</p>
            ) : (
              <ul className="divide-y divide-border">
                {assignments.map((a) => (
                  <li key={a.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="font-medium text-primary">{a.classes?.name ?? "Class"}</p>
                      <p className="text-xs text-muted-foreground">{a.subjects?.name ?? "Subject"}</p>
                    </div>
                    <Link to="/portal/homework" className="text-xs uppercase tracking-widest text-accent hover:underline">
                      Homework
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>

        <SectionCard title="Quick links">
          <div className="space-y-3">
            <QuickLink to="/portal/teach" label="My classes" icon={GraduationCap} />
            <QuickLink to="/portal/homework" label="Homework" icon={ClipboardCheck} />
            <QuickLink to="/portal/library" label="Library" icon={BookOpen} />
            <QuickLink to="/portal/messages" label="Messages" icon={MessageSquare} />
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Reminders">
        <ul className="grid gap-3 text-sm text-foreground/80 sm:grid-cols-2">
          <li className="flex items-start gap-3"><School className="mt-0.5 h-4 w-4 text-accent" /> Record attendance for each period.</li>
          <li className="flex items-start gap-3"><ClipboardCheck className="mt-0.5 h-4 w-4 text-accent" /> Grade submitted homework within 72 hours.</li>
          <li className="flex items-start gap-3"><Users className="mt-0.5 h-4 w-4 text-accent" /> Post updates to parents through Messages.</li>
        </ul>
      </SectionCard>
    </div>
  );
}
