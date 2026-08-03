import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/brandbridge/analytics")({
  component: HqAnalyticsPage,
});

type Counts = Record<string, number>;

function HqAnalyticsPage() {
  const [counts, setCounts] = useState<Counts>({});
  const [top, setTop] = useState<{ name: string; students: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const head = { count: "exact" as const, head: true };
      const [schools, activeSchools, students, staff, users, leads, news, events] = await Promise.all([
        supabase.from("schools").select("id", head),
        supabase.from("schools").select("id", head).eq("status", "active"),
        supabase.from("students").select("id", head),
        supabase.from("staff").select("id", head),
        supabase.from("user_roles").select("id", head),
        supabase.from("platform_leads").select("id", head),
        supabase.from("news").select("id", head),
        supabase.from("events").select("id", head),
      ]);
      setCounts({
        schools: schools.count ?? 0,
        active: activeSchools.count ?? 0,
        students: students.count ?? 0,
        staff: staff.count ?? 0,
        roles: users.count ?? 0,
        leads: leads.count ?? 0,
        news: news.count ?? 0,
        events: events.count ?? 0,
      });

      const { data: schoolRows } = await supabase.from("schools").select("id, name").order("name");
      const { data: studentRows } = await supabase.from("students").select("school_id").limit(5000);
      const tally = new Map<string, number>();
      for (const s of (studentRows as any[]) ?? []) tally.set(s.school_id, (tally.get(s.school_id) ?? 0) + 1);
      setTop(
        ((schoolRows as any[]) ?? [])
          .map((s) => ({ name: s.name as string, students: tally.get(s.id) ?? 0 }))
          .sort((a, b) => b.students - a.students)
          .slice(0, 8),
      );
      setLoading(false);
    })();
  }, []);

  const max = Math.max(1, ...top.map((t) => t.students));

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-accent">Operations</p>
        <h1 className="mt-1 font-serif text-3xl text-primary">Platform analytics</h1>
        <p className="mt-2 text-sm text-muted-foreground">Live totals across every tenant in the installation.</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Schools", counts.schools], ["Active schools", counts.active],
          ["Students", counts.students], ["Staff", counts.staff],
          ["Role grants", counts.roles], ["Enquiries", counts.leads],
          ["News posts", counts.news], ["Events", counts.events],
        ].map(([label, value]) => (
          <div key={label as string} className="rounded-sm border border-border bg-card p-4">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">{label}</p>
            <p className="mt-1 font-serif text-3xl text-primary">{loading ? "—" : Number(value ?? 0).toLocaleString()}</p>
          </div>
        ))}
      </div>

      <section className="rounded-sm border border-border bg-card p-4 md:p-6">
        <h2 className="font-serif text-xl text-primary">Students per school</h2>
        <div className="mt-4 space-y-3">
          {top.length === 0 && <p className="text-sm text-muted-foreground">No student records yet.</p>}
          {top.map((t) => (
            <div key={t.name} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3">
              <p className="truncate text-sm">{t.name}</p>
              <div className="h-2 rounded-full bg-muted">
                <div className="h-2 rounded-full bg-primary" style={{ width: `${(t.students / max) * 100}%` }} />
              </div>
              <p className="text-sm text-muted-foreground">{t.students}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
