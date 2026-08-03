import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";

export const Route = createFileRoute("/_authenticated/admin/assignments")({
  component: AssignmentsAdmin,
});

function AssignmentsAdmin() {
  const s = useSchool();
  const [rows, setRows] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [f, setF] = useState({ teacher_id: "", subject_id: "", class_id: "" });
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    const [ta, t, sb, cs] = await Promise.all([
      supabase.from("teacher_assignments").select("id, teacher_id, subjects:subjects(name), classes:classes(name)").eq("school_id", s.id),
      supabase.from("user_roles").select("user_id").eq("school_id", s.id).in("role", ["teacher", "class_teacher", "head_of_department"]),
      supabase.from("subjects").select("id,name").eq("school_id", s.id).order("name"),
      supabase.from("classes").select("id,name").eq("school_id", s.id).order("name"),
    ]);
    const ids = Array.from(new Set((t.data ?? []).map((r: any) => r.user_id)));
    let profMap = new Map<string, string>();
    if (ids.length) {
      const { data: profs } = await supabase.from("profiles").select("id, full_name").in("id", ids);
      (profs ?? []).forEach((p: any) => profMap.set(p.id, p.full_name ?? p.id));
    }
    setRows((ta.data ?? []).map((r: any) => ({ ...r, teacher_name: profMap.get(r.teacher_id) ?? r.teacher_id })));
    setTeachers(Array.from(profMap, ([id, name]) => ({ id, name })));
    setSubjects(sb.data ?? []); setClasses(cs.data ?? []);
  }
  useEffect(() => { load(); }, [s.id]);

  async function add(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    const { error } = await supabase.from("teacher_assignments").insert({ school_id: s.id, ...f });
    if (error) { setErr(error.message); return; }
    setF({ teacher_id: "", subject_id: "", class_id: "" }); load();
  }
  async function del(id: string) {
    if (!confirm("Remove assignment?")) return;
    await supabase.from("teacher_assignments").delete().eq("id", id); load();
  }

  return (
    <div>
      <p className="text-xs uppercase tracking-[0.3em] text-secondary">Academic</p>
      <h1 className="mt-2 font-serif text-4xl text-primary">Teacher assignments</h1>
      <span className="my-4 block gold-rule" />
      <p className="mb-4 text-sm text-muted-foreground">Assign a teacher to teach a subject to a specific class. This grants the teacher permission to enter marks for that class + subject.</p>

      <form onSubmit={add} className="mb-6 grid gap-2 rounded-sm border border-border bg-card p-4 sm:grid-cols-4">
        <select required value={f.teacher_id} onChange={(e) => setF({ ...f, teacher_id: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm">
          <option value="">— Teacher —</option>
          {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <select required value={f.subject_id} onChange={(e) => setF({ ...f, subject_id: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm">
          <option value="">— Subject —</option>
          {subjects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
        <select required value={f.class_id} onChange={(e) => setF({ ...f, class_id: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm">
          <option value="">— Class —</option>
          {classes.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
        <button className="rounded-sm bg-primary px-4 py-2 text-sm text-primary-foreground">Assign</button>
        {err && <p className="text-sm text-destructive sm:col-span-4">{err}</p>}
      </form>

      <div className="rounded-sm border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-widest text-muted-foreground"><tr><th className="p-3">Teacher</th><th className="p-3">Subject</th><th className="p-3">Class</th><th /></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id} className="border-t border-border">
              <td className="p-3">{r.teacher_name ?? r.teacher_id}</td>
              <td className="p-3">{r.subjects?.name}</td>
              <td className="p-3">{r.classes?.name}</td>
              <td className="p-3 text-right"><button onClick={() => del(r.id)} className="text-xs text-destructive">Remove</button></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
