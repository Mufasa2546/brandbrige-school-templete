import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";
import { DashboardHeader, QuickLink, SectionCard, StatCard } from "@/components/portal/DashboardKit";
import { BookOpen, CalendarCheck, ClipboardCheck, CreditCard, FileText, Library, MessageSquare } from "lucide-react";

export const Route = createFileRoute("/_authenticated/portal/student")({
  component: StudentDashboard,
});

function StudentDashboard() {
  const s = useSchool();
  const [stats, setStats] = useState({ homeworkDue: 0, submitted: 0, attendancePct: 0, avgMark: 0 });
  const [student, setStudent] = useState<any>(null);
  const [homework, setHomework] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const { data: st } = await supabase
        .from("students")
        .select("id, first_name, last_name, admission_number, class_id, classes(name)")
        .eq("user_id", u.user.id)
        .eq("school_id", s.id)
        .maybeSingle();
      setStudent(st);

      if (!st) return;

      const hwQuery = st.class_id
        ? supabase.from("homework").select("id, title, due_date, subjects(name)").eq("school_id", s.id).eq("class_id", st.class_id).order("due_date", { ascending: true }).limit(5)
        : Promise.resolve({ data: [] as any[] } as any);
      const [hw, subs, att, marks] = await Promise.all([
        hwQuery,
        supabase.from("homework_submissions").select("id, status, homework:homework_id!inner(school_id)").eq("homework.school_id", s.id).eq("student_id", st.id),
        supabase.from("attendance").select("status").eq("school_id", s.id).eq("student_id", st.id),
        supabase.from("marks").select("score, assessments(max_score)").eq("school_id", s.id).eq("student_id", st.id),
      ]);
      setHomework(hw.data ?? []);
      const total = att.data?.length ?? 0;
      const present = att.data?.filter((a: any) => a.status === "present").length ?? 0;
      const avg = marks.data && marks.data.length > 0
        ? Math.round((marks.data.reduce((acc: number, m: any) => acc + (Number(m.score) / Number(m.assessments?.max_score || 1)) * 100, 0) / marks.data.length))
        : 0;
      setStats({
        homeworkDue: hw.data?.length ?? 0,
        submitted: subs.data?.filter((x: any) => x.status !== "assigned").length ?? 0,
        attendancePct: total ? Math.round((present / total) * 100) : 0,
        avgMark: avg,
      });
    })();
  }, [s.id]);

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow="Student portal"
        title={student ? `Hello, ${student.first_name}` : "Student dashboard"}
        subtitle={student?.classes?.name ? `${student.classes.name} · ${student.admission_number ?? ""}` : "Your learning at a glance."}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Homework due" value={stats.homeworkDue} />
        <StatCard label="Submitted" value={stats.submitted} />
        <StatCard label="Attendance" value={`${stats.attendancePct}%`} />
        <StatCard label="Average mark" value={`${stats.avgMark}%`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SectionCard
            title="Upcoming homework"
            action={<Link to="/portal/my-homework" className="text-xs uppercase tracking-widest text-accent hover:underline">View all</Link>}
          >
            {homework.length === 0 ? (
              <p className="text-sm text-muted-foreground">No homework assigned yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {homework.map((h) => (
                  <li key={h.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="font-medium text-primary">{h.title}</p>
                      <p className="text-xs text-muted-foreground">{h.subjects?.name ?? "Subject"}</p>
                    </div>
                    <p className="text-xs text-muted-foreground">{h.due_date ? new Date(h.due_date).toLocaleDateString() : "No due date"}</p>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>

        <SectionCard title="Quick links">
          <div className="space-y-3">
            <QuickLink to="/portal/me" label="My results" icon={BookOpen} description="View marks and reports" />
            <QuickLink to="/portal/me-attendance" label="Attendance" icon={CalendarCheck} description="Term attendance record" />
            <QuickLink to="/portal/my-homework" label="Homework" icon={FileText} description="Assignments and submissions" />
            <QuickLink to="/portal/library" label="Library" icon={Library} description="Books and resources" />
            <QuickLink to="/portal/fees" label="Fees" icon={CreditCard} description="Statements and payments" />
            <QuickLink to="/portal/messages" label="Messages" icon={MessageSquare} description="Announcements" />
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Recent activity">
        <p className="text-sm text-muted-foreground">Submissions, grades and announcements will appear here.</p>
      </SectionCard>
    </div>
  );
}
