import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/portal/child-homework")({
  component: ChildHomework,
});

type Child = { id: string; first_name: string; last_name: string; class_id: string | null };

function ChildHomework() {
  const [children, setChildren] = useState<Child[]>([]);
  const [pick, setPick] = useState<string | null>(null);
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const { data } = await supabase.from("guardians")
        .select("students:students(id, first_name, last_name, class_id)")
        .eq("parent_user_id", u.user.id);
      const kids = (data ?? []).map((r: any) => r.students).filter(Boolean) as Child[];
      setChildren(kids);
      if (kids[0]) setPick(kids[0].id);
    })();
  }, []);

  useEffect(() => {
    if (!pick) return;
    const child = children.find((c) => c.id === pick);
    if (!child?.class_id) { setRows([]); return; }
    (async () => {
      const { data: hw } = await supabase.from("homework")
        .select("id, title, instructions, due_date, subjects:subjects(name)")
        .eq("class_id", child.class_id!)
        .order("due_date", { ascending: false, nullsFirst: false });
      const ids = (hw ?? []).map((h: any) => h.id);
      let subMap = new Map<string, any>();
      if (ids.length) {
        const { data: subs } = await supabase.from("homework_submissions")
          .select("homework_id, status, score, feedback, submitted_at, note")
          .eq("student_id", pick).in("homework_id", ids);
        (subs ?? []).forEach((s: any) => subMap.set(s.homework_id, s));
      }
      setRows((hw ?? []).map((h: any) => ({ ...h, submission: subMap.get(h.id) ?? null })));
    })();
  }, [pick, children]);

  return (
    <div>
      <p className="text-xs uppercase tracking-[0.3em] text-secondary">Family</p>
      <h1 className="mt-2 font-serif text-4xl text-primary">Homework tracker</h1>
      <span className="my-4 block gold-rule" />
      {children.length === 0 ? (
        <p className="text-muted-foreground">No children linked to your account yet.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {children.map((c) => (
              <button key={c.id} onClick={() => setPick(c.id)}
                className={`rounded-sm border px-3 py-2 text-sm ${pick === c.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>
                {c.first_name} {c.last_name}
              </button>
            ))}
          </div>
          <div className="mt-6 space-y-3">
            {rows.length === 0 ? (
              <p className="text-sm text-muted-foreground">No homework yet.</p>
            ) : rows.map((r) => (
              <div key={r.id} className="rounded-sm border border-border bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-secondary">{r.subjects?.name}</p>
                    <h3 className="mt-1 font-serif text-xl text-primary">{r.title}</h3>
                    {r.due_date && <p className="text-xs text-muted-foreground">Due {r.due_date}</p>}
                  </div>
                  <span className={`rounded-sm px-2 py-1 text-xs ${
                    r.submission?.status === "graded" ? "bg-primary text-primary-foreground"
                    : r.submission ? "bg-muted"
                    : "bg-destructive/10 text-destructive"
                  }`}>
                    {r.submission ? `${r.submission.status}${r.submission.score !== null && r.submission.score !== undefined ? ` · ${r.submission.score}` : ""}` : "not submitted"}
                  </span>
                </div>
                {r.submission?.feedback && (
                  <p className="mt-2 text-sm text-muted-foreground"><span className="font-medium text-primary">Feedback:</span> {r.submission.feedback}</p>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
