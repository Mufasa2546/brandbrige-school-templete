import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/portal/me")({
  component: MyResults,
});

function MyResults() {
  const [rows, setRows] = useState<any[]>([]);
  const [linked, setLinked] = useState<boolean | null>(null);
  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) { setLinked(false); return; }
      const { data: me } = await supabase.from("students").select("id").eq("user_id", u.user.id).maybeSingle();
      if (!me) { setLinked(false); return; }
      setLinked(true);
      const { data } = await supabase.from("marks")
        .select("score, assessments:assessments(name, max_score, date, subjects:subjects(name))")
        .eq("student_id", me.id).order("created_at", { ascending: false });
      setRows(data ?? []);
    })();
  }, []);
  return (
    <div>
      <p className="text-xs uppercase tracking-[0.3em] text-secondary">Academics</p>
      <h1 className="mt-2 font-serif text-4xl text-primary">My results</h1>
      <span className="my-4 block gold-rule" />
      <div className="rounded-sm border border-border bg-card p-6">
        {linked === false ? (
          <div className="rounded-sm border border-amber-500/40 bg-amber-500/5 p-4 text-sm text-amber-900">
            <p className="font-medium">No student record linked to this account.</p>
            <p className="mt-1 text-xs">Ask an administrator to link your student profile — or run "Repair demo links" in the Developer Testing Center.</p>
          </div>
        ) : rows.length === 0 ? <p className="text-muted-foreground">No results yet.</p> : (
          <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="text-left text-xs uppercase tracking-widest text-muted-foreground">
              <tr><th className="pb-2">Subject</th><th className="pb-2">Assessment</th><th className="pb-2">Date</th><th className="pb-2">Score</th></tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t border-border">
                  <td className="py-2">{r.assessments?.subjects?.name}</td>
                  <td className="py-2">{r.assessments?.name}</td>
                  <td className="py-2 text-muted-foreground">{r.assessments?.date ?? "—"}</td>
                  <td className="py-2 font-medium">{r.score} / {r.assessments?.max_score}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </div>
  );
}
