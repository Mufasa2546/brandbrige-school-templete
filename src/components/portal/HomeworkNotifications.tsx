import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";
import { loadMyRoles, TEACHER_ROLES, type AppRole } from "@/lib/portal";
import { cn } from "@/lib/utils";

type Item = {
  id: string;
  kind: "new_homework" | "submission" | "graded";
  title: string;
  detail: string;
  at: string;
  href: string;
};

const LS_KEY = "bb.hw.lastSeenAt";

export function HomeworkNotifications() {
  const school = useSchool();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user || cancelled) return;
      const lastSeen = localStorage.getItem(LS_KEY) ?? new Date(Date.now() - 30 * 864e5).toISOString();
      const roles = await loadMyRoles(school.id);
      const isTeacher = roles.some((r) => TEACHER_ROLES.includes(r as AppRole));
      const isStudent = roles.includes("student" as AppRole);
      const isParent = roles.includes("parent" as AppRole);

      const collected: Item[] = [];

      // New homework announcements (school-wide, RLS filters)
      const { data: hw } = await supabase
        .from("homework")
        .select("id,title,due_date,created_at,class_id")
        .eq("school_id", school.id)
        .order("created_at", { ascending: false })
        .limit(10);
      (hw ?? []).forEach((h: any) => {
        collected.push({
          id: `hw-${h.id}`,
          kind: "new_homework",
          title: "New homework posted",
          detail: h.title + (h.due_date ? ` · due ${new Date(h.due_date).toLocaleDateString()}` : ""),
          at: h.created_at,
          href: (isTeacher ? `/portal/homework#hw-${h.id}` : isParent ? `/portal/child-homework#hw-${h.id}` : `/portal/my-homework#hw-${h.id}`),
        });
      });

      // Submissions (for teachers)
      if (isTeacher) {
        const { data: subs } = await supabase
          .from("homework_submissions")
          .select("id,submitted_at,graded_at,score,homework:homework_id!inner(title,school_id)")
          .eq("homework.school_id", school.id)
          .order("submitted_at", { ascending: false })
          .limit(10);
        (subs ?? []).forEach((s: any) => {
          if (s.submitted_at) {
            collected.push({
              id: `sub-${s.id}`,
              kind: "submission",
              title: "Homework submitted",
              detail: s.homework?.title ?? "Submission received",
              at: s.submitted_at,
              href: "/portal/homework",
            });
          }
        });
      }

      // Graded feedback (for students/parents)
      if (isStudent || isParent) {
        const { data: graded } = await supabase
          .from("homework_submissions")
          .select("id,graded_at,score,homework:homework_id!inner(title,school_id)")
          .eq("homework.school_id", school.id)
          .not("graded_at", "is", null)
          .order("graded_at", { ascending: false })
          .limit(10);
        (graded ?? []).forEach((g: any) => {
          collected.push({
            id: `grd-${g.id}`,
            kind: "graded",
            title: "Homework graded",
            detail: `${g.homework?.title ?? "Homework"}${g.score != null ? ` · ${g.score}` : ""}`,
            at: g.graded_at,
            href: isParent ? "/portal/child-homework" : "/portal/my-homework",
          });
        });
      }

      collected.sort((a, b) => (a.at < b.at ? 1 : -1));
      const trimmed = collected.slice(0, 12);
      if (cancelled) return;
      setItems(trimmed);
      setUnread(trimmed.filter((i) => i.at > lastSeen).length);
    }
    load();
    const t = setInterval(load, 60_000);
    return () => { cancelled = true; clearInterval(t); };
    }, [school.id]);

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      localStorage.setItem(LS_KEY, new Date().toISOString());
      setUnread(0);
    }
  }

  return (
    <div className="relative">
      <button
        onClick={toggle}
        aria-label="Notifications"
        className="relative grid h-10 w-10 place-items-center rounded-sm border border-border bg-background transition-colors hover:border-accent hover:text-accent"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 grid h-5 min-w-[20px] place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-foreground">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <>
          <button className="fixed inset-0 z-40 cursor-default" aria-label="Close" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-sm border border-border bg-card shadow-lg">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <p className="font-serif text-sm text-primary">Notifications</p>
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Homework</span>
            </div>
            <div className="max-h-96 overflow-y-auto">
              {items.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">You're all caught up.</p>
              ) : (
                items.map((n) => (
                  <Link
                    key={n.id}
                    to={n.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "block border-b border-border/50 px-4 py-3 text-sm transition-colors hover:bg-muted",
                    )}
                  >
                    <p className="font-medium text-foreground">{n.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{n.detail}</p>
                    <p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground/70">
                      {new Date(n.at).toLocaleString()}
                    </p>
                  </Link>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
