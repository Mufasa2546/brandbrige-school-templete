import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";

export const Route = createFileRoute("/_authenticated/portal/homework")({
  component: TeacherHomework,
});

type Assignment = {
  id: string;
  class_id: string;
  subject_id: string;
  classes: { id: string; name: string } | null;
  subjects: { id: string; name: string } | null;
};

type Homework = {
  id: string;
  title: string;
  instructions: string | null;
  due_date: string | null;
  class_id: string;
  subject_id: string;
  created_at: string;
};

type Submission = {
  id: string;
  student_id: string;
  note: string | null;
  status: string;
  score: number | null;
  feedback: string | null;
  submitted_at: string;
  students: { first_name: string; last_name: string; student_number: string } | null;
};

function TeacherHomework() {
  const s = useSchool();
  const [uid, setUid] = useState<string | null>(null);
  const [assigns, setAssigns] = useState<Assignment[]>([]);
  const [pickedAssign, setPickedAssign] = useState<string | null>(null);
  const [items, setItems] = useState<Homework[]>([]);
  const [pickedHw, setPickedHw] = useState<string | null>(null);
  const [subs, setSubs] = useState<Submission[]>([]);
  const [form, setForm] = useState({ title: "", instructions: "", due_date: "" });
  const [attachment, setAttachment] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUid(data.user?.id ?? null));
  }, []);

  useEffect(() => {
    if (!uid) return;
    supabase.from("teacher_assignments")
      .select("id, class_id, subject_id, classes:classes(id,name), subjects:subjects(id,name)")
      .eq("teacher_id", uid).eq("school_id", s.id)
      .then(({ data }) => setAssigns((data as any) ?? []));
  }, [uid, s.id]);

  const current = useMemo(() => assigns.find((a) => a.id === pickedAssign) ?? null, [assigns, pickedAssign]);

  async function loadHw() {
    if (!current) { setItems([]); return; }
    const { data } = await supabase.from("homework")
      .select("id, title, instructions, due_date, class_id, subject_id, created_at")
      .eq("class_id", current.class_id).eq("subject_id", current.subject_id)
      .order("created_at", { ascending: false });
    setItems((data as any) ?? []);
  }
  useEffect(() => { loadHw(); setPickedHw(null); }, [current?.id]);

  useEffect(() => {
    if (!pickedHw) { setSubs([]); return; }
    supabase.from("homework_submissions")
      .select("id, student_id, note, status, score, feedback, submitted_at, students:students(first_name, last_name, student_number)")
      .eq("homework_id", pickedHw)
      .order("submitted_at", { ascending: false })
      .then(({ data }) => setSubs((data as any) ?? []));
  }, [pickedHw]);

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!current || !uid) return;
    let attachment_path: string | null = null;
    if (attachment) {
      setUploading(true);
      const ext = attachment.name.split(".").pop() || "bin";
      const path = `${s.id}/homework/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage.from("school-assets").upload(path, attachment, {
        contentType: attachment.type || undefined,
      });
      setUploading(false);
      if (upErr) { setMsg(`Attachment upload failed: ${upErr.message}`); return; }
      const { data: signed } = await supabase.storage.from("school-assets").createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
      attachment_path = signed?.signedUrl ?? path;
    }
    const { error } = await supabase.from("homework").insert({
      school_id: s.id,
      class_id: current.class_id,
      subject_id: current.subject_id,
      teacher_id: uid,
      title: form.title,
      instructions: form.instructions || null,
      due_date: form.due_date || null,
      attachment_path,
    });
    if (error) { setMsg(error.message); return; }
    setForm({ title: "", instructions: "", due_date: "" });
    setAttachment(null);
    setMsg("Homework published.");
    loadHw();
  }

  async function del(id: string) {
    if (!confirm("Delete this homework?")) return;
    await supabase.from("homework").delete().eq("id", id);
    if (pickedHw === id) setPickedHw(null);
    loadHw();
  }

  async function grade(sub: Submission, patch: { score?: number; feedback?: string }) {
    const { error } = await supabase.from("homework_submissions")
      .update({ ...patch, graded_by: uid, graded_at: new Date().toISOString(), status: "graded" })
      .eq("id", sub.id);
    if (error) { setMsg(error.message); return; }
    setSubs((prev) => prev.map((x) => x.id === sub.id ? { ...x, ...patch, status: "graded" } : x));
  }

  return (
    <div>
      <p className="text-xs uppercase tracking-[0.3em] text-secondary">Teaching</p>
      <h1 className="mt-2 font-serif text-4xl text-primary">Homework</h1>
      <span className="my-4 block gold-rule" />

      {assigns.length === 0 ? (
        <p className="text-muted-foreground">You have no class or subject assignments yet.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {assigns.map((a) => (
              <button key={a.id} onClick={() => setPickedAssign(a.id)}
                className={`rounded-sm border px-3 py-2 text-sm ${pickedAssign === a.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>
                {a.classes?.name} · {a.subjects?.name}
              </button>
            ))}
          </div>

          {current && (
            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.3fr]">
              <div className="rounded-sm border border-border bg-card p-6">
                <h2 className="font-serif text-xl text-primary">Publish homework</h2>
                <span className="my-3 block gold-rule" />
                <form onSubmit={publish} className="space-y-3">
                  <input required placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" />
                  <textarea rows={5} placeholder="Instructions" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                    className="w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" />
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="text-xs uppercase tracking-widest text-secondary">Due</label>
                    <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                      className="rounded-sm border border-input bg-background px-3 py-1.5 text-sm" />
                    <label className="text-xs uppercase tracking-widest text-secondary">Attachment</label>
                    <input type="file" onChange={(e) => setAttachment(e.target.files?.[0] ?? null)}
                      className="max-w-[220px] rounded-sm border border-input bg-background px-2 py-1 text-xs" />
                    <button disabled={uploading} className="ml-auto rounded-sm bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-60">
                      {uploading ? "Uploading…" : "Publish"}
                    </button>
                  </div>
                </form>

                <h3 className="mt-8 font-serif text-lg text-primary">Published</h3>
                <span className="my-3 block gold-rule" />
                {items.length === 0 ? <p className="text-sm text-muted-foreground">Nothing yet.</p> : (
                  <ul className="space-y-2">
                    {items.map((h) => (
                      <li key={h.id}>
                        <button onClick={() => setPickedHw(h.id)}
                          className={`w-full rounded-sm border px-3 py-2 text-left text-sm ${pickedHw === h.id ? "border-primary bg-parchment" : "border-border"}`}>
                          <div className="flex items-center justify-between">
                            <span className="font-medium">{h.title}</span>
                            <button onClick={(e) => { e.stopPropagation(); del(h.id); }} className="text-xs text-destructive">Delete</button>
                          </div>
                          <div className="text-xs text-muted-foreground">Due: {h.due_date ?? "—"}</div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-sm border border-border bg-card p-6">
                <h2 className="font-serif text-xl text-primary">Submissions</h2>
                <span className="my-3 block gold-rule" />
                {!pickedHw ? (
                  <p className="text-sm text-muted-foreground">Select a homework to view submissions.</p>
                ) : subs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No submissions yet.</p>
                ) : (
                  <div className="space-y-3">
                    {subs.map((sub) => (
                      <div key={sub.id} className="rounded-sm border border-border p-3 text-sm">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">{sub.students?.last_name}, {sub.students?.first_name}
                              <span className="ml-2 text-xs text-muted-foreground">({sub.students?.student_number})</span>
                            </p>
                            <p className="text-xs text-muted-foreground">Submitted {new Date(sub.submitted_at).toLocaleString()}</p>
                          </div>
                          <span className={`rounded-sm px-2 py-1 text-xs ${sub.status === "graded" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{sub.status}</span>
                        </div>
                        {sub.note && <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{sub.note}</p>}
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <input type="number" step="0.01" placeholder="Score" defaultValue={sub.score ?? ""}
                            onBlur={(e) => e.target.value !== "" && grade(sub, { score: Number(e.target.value) })}
                            className="w-24 rounded-sm border border-input bg-background px-2 py-1 text-sm" />
                          <input placeholder="Feedback" defaultValue={sub.feedback ?? ""}
                            onBlur={(e) => grade(sub, { feedback: e.target.value })}
                            className="flex-1 rounded-sm border border-input bg-background px-2 py-1 text-sm" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          {msg && <p className="mt-4 text-sm text-secondary">{msg}</p>}
        </>
      )}
    </div>
  );
}
