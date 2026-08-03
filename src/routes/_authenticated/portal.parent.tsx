import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";
import { DashboardHeader, QuickLink, SectionCard, StatCard } from "@/components/portal/DashboardKit";
import { Bus, ClipboardCheck, CreditCard, MessageSquare, Stethoscope, Users } from "lucide-react";

export const Route = createFileRoute("/_authenticated/portal/parent")({
  component: ParentDashboard,
});

function ParentDashboard() {
  const s = useSchool();
  const [children, setChildren] = useState<any[]>([]);
  const [stats, setStats] = useState({ children: 0, dueHomework: 0, avgAttendance: 0 });

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const { data: kids } = await supabase
        .from("guardians")
        .select("student_id, relationship, students(id, first_name, last_name, admission_number, class_id, classes(name))")
        .eq("school_id", s.id)
        .eq("parent_user_id", u.user.id);

      const list = (kids ?? []).map((k: any) => ({ ...k.students, relationship: k.relationship }));
      setChildren(list);

      if (list.length === 0) {
        setStats({ children: 0, dueHomework: 0, avgAttendance: 0 });
        return;
      }
      const ids = list.map((c: any) => c.id);
      const classIds = Array.from(new Set(list.map((c: any) => c.class_id).filter(Boolean)));
      const [hw, att] = await Promise.all([
        classIds.length ? supabase.from("homework").select("id").eq("school_id", s.id).in("class_id", classIds) : Promise.resolve({ data: [] as any[] }),
        supabase.from("attendance").select("status, student_id").eq("school_id", s.id).in("student_id", ids),
      ]);
      const total = att.data?.length ?? 0;
      const present = att.data?.filter((a: any) => a.status === "present").length ?? 0;
      setStats({
        children: list.length,
        dueHomework: hw.data?.length ?? 0,
        avgAttendance: total ? Math.round((present / total) * 100) : 0,
      });
    })();
  }, [s.id]);

  return (
    <div className="space-y-6">
      <DashboardHeader eyebrow="Parent portal" title="Family dashboard" subtitle="Track your children's progress and school life." />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Children" value={stats.children} />
        <StatCard label="Active homework" value={stats.dueHomework} />
        <StatCard label="Attendance" value={`${stats.avgAttendance}%`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SectionCard
            title="My children"
            action={<Link to="/portal/children" className="text-xs uppercase tracking-widest text-accent hover:underline">Manage</Link>}
          >
            {children.length === 0 ? (
              <p className="text-sm text-muted-foreground">No children linked yet. Contact your school administrator.</p>
            ) : (
              <ul className="divide-y divide-border">
                {children.map((c) => (
                  <li key={c.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="font-medium text-primary">{c.first_name} {c.last_name}</p>
                      <p className="text-xs text-muted-foreground">{c.classes?.name ?? "Unassigned"} · {c.admission_number ?? "—"}</p>
                    </div>
                    <Link to="/portal/child" className="text-xs uppercase tracking-widest text-accent hover:underline">
                      View
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>

        <SectionCard title="Quick links">
          <div className="space-y-3">
            <QuickLink to="/portal/children" label="My children" icon={Users} />
            <QuickLink to="/portal/child-homework" label="Homework tracker" icon={ClipboardCheck} />
            <QuickLink to="/portal/fees" label="Pay fees" icon={CreditCard} />
            <QuickLink to="/portal/transport" label="Transport" icon={Bus} />
            <QuickLink to="/portal/medical" label="Medical" icon={Stethoscope} />
            <QuickLink to="/portal/messages" label="Messages" icon={MessageSquare} />
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
