import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/portal/my-homework")({
  component: MyHomework,
});

type Row = {
  id: string;
  title: string;
  instructions: string | null;
  due_date: string | null;
  subjects: { name: string } | null;
  submission: { id: string; note: string | null; status: string; score: number | null; feedback: string | null } | null;
};

function MyHomework() {
  const [studentId, setStudentId] = useState<string | null>(null);
  const [classId, setClassId] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { data: me } = await supabase.from("students").select("id, class_id").eq("user_id", u.user.id).maybeSingle();
    if (!me) return;
    setStudentId(me.id);
    setClassId(me.class_id);
    const { data: hw } = await supabase.from("homework")
      .select("id, title, instructions, due_date, subjects:subjects(name)")
      .eq("class_id", me.class_id!)
      .order("due_date", { ascending: true, nullsFirst: false });
    const ids = (hw ?? []).map((h: any) => h.id);
    let subMap = new Map<string, any>();
    if (ids.length) {
      const { data: mySubs } = await supabase.from("homework_submissions")
        .select("id, homework_id, note, status, score, feedback")
        .eq("student_id", me.id).in("homework_id", ids);
      (mySubs ?? []).forEach((s: any) => subMap.set(s.homework_id, s));
    }
    setRows((hw ?? []).map((h: any) => ({ ...h, submission: subMap.get(h.id) ?? null })));
  }
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!rows.length) return;
    const hash = window.location.hash?.replace("#", "");
    if (hash) {
      const el = document.getElementById(hash);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [rows]);

  async function submit(hwId: string) {
    if (!studentId) return;
    const note = draft[hwId] ?? "";
    if (!note.trim()) { setMsg("Write something before submitting."); return; }
    const { error } = await supabase.from("homework_submissions").upsert({
      homework_id: hwId, student_id: studentId, note, status: "submitted",
    }, { onConflict: "homework_id,student_id" });
    if (error) { setMsg(error.message); return; }
    setDraft({ ...draft, [hwId]: "" });
    setMsg("Submitted.");
    load();
  }

  return (
    <div>
      <p className="text-xs uppercase tracking-[0.3em] text-secondary">Academics</p>
      <h1 className="mt-2 font-serif text-4xl text-primary">My homework</h1>
      <span className="my-4 block gold-rule" />
      {!classId ? (
        <div className="rounded-sm border border-amber-500/40 bg-amber-500/5 p-6 text-sm text-amber-900">
          <p className="font-medium">No student record linked to this account yet.</p>
          <p className="mt-1 text-xs">
            Ask an administrator to link your student profile, or (developer) run
            <code className="mx-1 rounded bg-white/60 px-1 py-0.5 font-mono">Admin → Testing Center → Demo Data → Repair demo links</code>
            to re-attach demo accounts.
          </p>
        </div>
      ) : rows.length === 0 ? (
        <p className="text-muted-foreground">No homework set. Enjoy the break.</p>
      ) : (
        <div className="space-y-4">
          {rows.map((r) => (
            <div key={r.id} id={`hw-${r.id}`} className="scroll-mt-24 rounded-sm border border-border bg-card p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs uppercase tracking-widest text-secondary">{r.subjects?.name}</p>
                  <h2 className="mt-1 font-serif text-2xl text-primary">{r.title}</h2>
                  {r.due_date && <p className="mt-1 text-xs text-muted-foreground">Due {r.due_date}</p>}
                </div>
                {r.submission && (
                  <span className={`rounded-sm px-2 py-1 text-xs ${r.submission.status === "graded" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                    {r.submission.status}{r.submission.score !== null ? ` · ${r.submission.score}` : ""}
                  </span>
                )}
              </div>
              {r.instructions && <p className="mt-3 whitespace-pre-wrap text-sm text-foreground/80">{r.instructions}</p>}

              {r.submission ? (
                <div className="mt-4 rounded-sm border border-border bg-parchment p-3 text-sm">
                  <p className="font-medium text-primary">Your submission</p>
                  <p className="mt-1 whitespace-pre-wrap">{r.submission.note}</p>
                  {r.submission.feedback && (
                    <>
                      <p className="mt-3 text-xs uppercase tracking-widest text-secondary">Teacher feedback</p>
                      <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{r.submission.feedback}</p>
                    </>
                  )}
                </div>
              ) : (
                <div className="mt-4 space-y-2">
                  <textarea rows={4} placeholder="Type your answer or notes about your submission…"
                    value={draft[r.id] ?? ""} onChange={(e) => setDraft({ ...draft, [r.id]: e.target.value })}
                    className="w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" />
                  <button onClick={() => submit(r.id)} className="rounded-sm bg-primary px-4 py-2 text-sm text-primary-foreground">Submit</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {msg && <p className="mt-4 text-sm text-secondary">{msg}</p>}
    </div>
  );
}
