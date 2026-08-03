import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";

export const Route = createFileRoute("/_authenticated/admin/classes")({
  component: ClassesAdmin,
});

function ClassesAdmin() {
  const s = useSchool();
  const [rows, setRows] = useState<any[]>([]);
  const [years, setYears] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [f, setF] = useState({ name: "", grade_level: "", academic_year_id: "", class_teacher_id: "" });
  const [newYear, setNewYear] = useState({ name: "", start_date: "", end_date: "" });
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    const [{ data: c }, { data: y }, { data: t }] = await Promise.all([
      supabase.from("classes").select("*, academic_years:academic_years(name)").eq("school_id", s.id).order("name"),
      supabase.from("academic_years").select("*").eq("school_id", s.id).order("start_date", { ascending: false }),
      supabase.from("user_roles").select("user_id").eq("school_id", s.id).in("role", ["teacher", "class_teacher", "head_of_department"]),
    ]);
    setRows(c ?? []); setYears(y ?? []);
    const ids = Array.from(new Set((t ?? []).map((r: any) => r.user_id)));
    if (ids.length) {
      const { data: profs } = await supabase.from("profiles").select("id, full_name").in("id", ids);
      setTeachers((profs ?? []).map((p: any) => ({ id: p.id, name: p.full_name ?? p.id })));
    } else setTeachers([]);
  }
  useEffect(() => { load(); }, [s.id]);

  async function addClass(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    const { error } = await supabase.from("classes").insert({
      school_id: s.id, name: f.name, grade_level: f.grade_level || null,
      academic_year_id: f.academic_year_id || null, class_teacher_id: f.class_teacher_id || null,
    });
    if (error) { setErr(error.message); return; }
    setF({ name: "", grade_level: "", academic_year_id: "", class_teacher_id: "" }); load();
  }
  async function addYear(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    const { error } = await supabase.from("academic_years").insert({ school_id: s.id, ...newYear });
    if (error) { setErr(error.message); return; }
    setNewYear({ name: "", start_date: "", end_date: "" }); load();
  }
  async function del(id: string) {
    if (!confirm("Delete class?")) return;
    await supabase.from("classes").delete().eq("id", id); load();
  }

  return (
    <div>
      <p className="text-xs uppercase tracking-[0.3em] text-secondary">Academic</p>
      <h1 className="mt-2 font-serif text-4xl text-primary">Classes</h1>
      <span className="my-4 block gold-rule" />

      <div className="mb-6 rounded-sm border border-border bg-card p-4">
        <h2 className="font-serif text-lg text-primary">Academic years</h2>
        <form onSubmit={addYear} className="mt-3 grid gap-2 sm:grid-cols-4">
          <input required placeholder="e.g. 2026" value={newYear.name} onChange={(e) => setNewYear({ ...newYear, name: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
          <input required type="date" value={newYear.start_date} onChange={(e) => setNewYear({ ...newYear, start_date: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
          <input required type="date" value={newYear.end_date} onChange={(e) => setNewYear({ ...newYear, end_date: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
          <button className="rounded-sm bg-secondary px-4 py-2 text-sm text-secondary-foreground">Add year</button>
        </form>
        {years.length > 0 && <p className="mt-3 text-xs text-muted-foreground">{years.map((y) => y.name).join(" · ")}</p>}
      </div>

      <form onSubmit={addClass} className="mb-6 grid gap-2 rounded-sm border border-border bg-card p-4 sm:grid-cols-4">
        <input required placeholder="Class name (e.g. Form 1A)" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm sm:col-span-2" />
        <input placeholder="Grade / level" value={f.grade_level} onChange={(e) => setF({ ...f, grade_level: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        <select value={f.academic_year_id} onChange={(e) => setF({ ...f, academic_year_id: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm">
          <option value="">— Year —</option>
          {years.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
        </select>
        <select value={f.class_teacher_id} onChange={(e) => setF({ ...f, class_teacher_id: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm sm:col-span-3">
          <option value="">— Class teacher —</option>
          {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        {err && <p className="text-sm text-destructive sm:col-span-4">{err}</p>}
        <button className="rounded-sm bg-primary px-4 py-2 text-sm text-primary-foreground sm:col-span-4">Add class</button>
      </form>

      <div className="rounded-sm border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-widest text-muted-foreground"><tr><th className="p-3">Class</th><th className="p-3">Grade</th><th className="p-3">Year</th><th /></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id} className="border-t border-border">
              <td className="p-3">{r.name}</td><td className="p-3 text-muted-foreground">{r.grade_level ?? "—"}</td>
              <td className="p-3 text-muted-foreground">{r.academic_years?.name ?? "—"}</td>
              <td className="p-3 text-right"><button onClick={() => del(r.id)} className="text-xs text-destructive">Delete</button></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
