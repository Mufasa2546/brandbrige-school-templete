import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/portal/children")({
  component: MyChildren,
});

type Child = { id: string; first_name: string; last_name: string; student_number: string };

function MyChildren() {
  const [children, setChildren] = useState<Child[]>([]);
  const [pick, setPick] = useState<string | null>(null);
  const [marks, setMarks] = useState<any[]>([]);
  const [att, setAtt] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const { data } = await supabase.from("guardians")
        .select("students:students(id, first_name, last_name, student_number)")
        .eq("parent_user_id", u.user.id);
      const kids = (data ?? []).map((r: any) => r.students).filter(Boolean) as Child[];
      setChildren(kids);
      if (kids[0]) setPick(kids[0].id);
    })();
  }, []);

  useEffect(() => {
    if (!pick) return;
    supabase.from("marks").select("score, assessments:assessments(name, max_score, date, subjects:subjects(name))")
      .eq("student_id", pick).order("created_at", { ascending: false }).then(({ data }) => setMarks(data ?? []));
    supabase.from("attendance").select("date, status").eq("student_id", pick).order("date", { ascending: false }).limit(60)
      .then(({ data }) => setAtt(data ?? []));
  }, [pick]);

  return (
    <div>
      <p className="text-xs uppercase tracking-[0.3em] text-secondary">Family</p>
      <h1 className="mt-2 font-serif text-4xl text-primary">My children</h1>
      <span className="my-4 block gold-rule" />
      {children.length === 0 ? (
        <p className="text-muted-foreground">No children linked to your account yet. Please contact the school office.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {children.map((c) => (
              <button key={c.id} onClick={() => setPick(c.id)} className={`rounded-sm border px-3 py-2 text-sm ${pick === c.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>
                {c.first_name} {c.last_name}
              </button>
            ))}
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="rounded-sm border border-border bg-card p-6">
              <h2 className="font-serif text-xl text-primary">Recent marks</h2>
              <span className="my-3 block gold-rule" />
              {marks.length === 0 ? <p className="text-sm text-muted-foreground">No marks yet.</p> : (
                <table className="w-full text-sm"><tbody>
                  {marks.slice(0, 20).map((m, i) => (
                    <tr key={i} className="border-t border-border">
                      <td className="py-2">{m.assessments?.subjects?.name}</td>
                      <td className="py-2 text-muted-foreground">{m.assessments?.name}</td>
                      <td className="py-2 text-right font-medium">{m.score}/{m.assessments?.max_score}</td>
                    </tr>
                  ))}
                </tbody></table>
              )}
            </div>
            <div className="rounded-sm border border-border bg-card p-6">
              <h2 className="font-serif text-xl text-primary">Recent attendance</h2>
              <span className="my-3 block gold-rule" />
              {att.length === 0 ? <p className="text-sm text-muted-foreground">No records.</p> : (
                <table className="w-full text-sm"><tbody>
                  {att.slice(0, 20).map((r, i) => (
                    <tr key={i} className="border-t border-border"><td className="py-2">{r.date}</td><td className="py-2 capitalize">{r.status}</td></tr>
                  ))}
                </tbody></table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
