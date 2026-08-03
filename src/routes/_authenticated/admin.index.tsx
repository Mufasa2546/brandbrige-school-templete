import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";
import { BookOpen, Calendar, ClipboardList, GraduationCap, Image, Newspaper, School, Settings, UserSquare2, Users } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: AdminOverview,
});

function AdminOverview() {
  const s = useSchool();
  const [counts, setCounts] = useState({ students: 0, staff: 0, parents: 0, classes: 0, news: 0, events: 0 });
  useEffect(() => {
    (async () => {
      const [st, sf, p, c, n, e] = await Promise.all([
        supabase.from("students").select("id", { count: "exact", head: true }).eq("school_id", s.id),
        supabase.from("staff").select("id", { count: "exact", head: true }).eq("school_id", s.id),
        supabase.from("guardians").select("id", { count: "exact", head: true }).eq("school_id", s.id),
        supabase.from("classes").select("id", { count: "exact", head: true }).eq("school_id", s.id),
        supabase.from("news").select("id", { count: "exact", head: true }).eq("school_id", s.id),
        supabase.from("events").select("id", { count: "exact", head: true }).eq("school_id", s.id),
      ]);
      setCounts({
        students: st.count ?? 0,
        staff: sf.count ?? 0,
        parents: p.count ?? 0,
        classes: c.count ?? 0,
        news: n.count ?? 0,
        events: e.count ?? 0,
      });
    })();
  }, [s.id]);

  const cards = [
    { l: "Students", v: counts.students },
    { l: "Teachers & staff", v: counts.staff },
    { l: "Parents", v: counts.parents },
    { l: "Classes", v: counts.classes },
    { l: "News articles", v: counts.news },
    { l: "Events", v: counts.events },
  ];

  const links = [
    { to: "/admin/students", label: "Students", icon: UserSquare2 },
    { to: "/admin/parents", label: "Parents", icon: Users },
    { to: "/admin/staff", label: "Teachers & staff", icon: GraduationCap },
    { to: "/admin/classes", label: "Classes", icon: School },
    { to: "/admin/subjects", label: "Subjects", icon: BookOpen },
    { to: "/admin/assignments", label: "Assignments", icon: ClipboardList },
    { to: "/admin/news", label: "News", icon: Newspaper },
    { to: "/admin/events", label: "Events", icon: Calendar },
    { to: "/admin/gallery", label: "Gallery", icon: Image },
    { to: "/admin/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-secondary">Welcome back</p>
        <h1 className="mt-2 font-serif text-4xl text-primary">{s.name}</h1>
        <span className="my-4 block gold-rule" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <div key={c.l} className="crest-frame rounded-sm bg-card p-6">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">{c.l}</p>
            <p className="mt-2 font-serif text-4xl text-primary">{c.v}</p>
          </div>
        ))}
      </div>

      <section className="rounded-sm border border-border bg-card p-6">
        <h2 className="font-serif text-xl text-primary">Manage</h2>
        <span className="my-3 block gold-rule" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="group flex items-center gap-3 rounded-sm border border-border p-3 text-sm transition-colors hover:border-accent hover:bg-muted"
            >
              <span className="rounded-sm bg-primary/10 p-2 text-primary group-hover:bg-primary group-hover:text-primary-foreground">
                <l.icon className="h-4 w-4" />
              </span>
              <span className="font-medium text-primary">{l.label}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
