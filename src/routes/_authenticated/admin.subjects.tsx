import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";

export const Route = createFileRoute("/_authenticated/admin/subjects")({
  component: SubjectsAdmin,
});

function SubjectsAdmin() {
  const s = useSchool();
  const [rows, setRows] = useState<any[]>([]);
  const [depts, setDepts] = useState<any[]>([]);
  const [f, setF] = useState({ name: "", code: "", department_id: "" });
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    const [{ data: subj }, { data: d }] = await Promise.all([
      supabase.from("subjects").select("*, departments:departments(name)").eq("school_id", s.id).order("name"),
      supabase.from("departments").select("id,name").eq("school_id", s.id).order("name"),
    ]);
    setRows(subj ?? []); setDepts(d ?? []);
  }
  useEffect(() => { load(); }, [s.id]);

  async function add(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    const { error } = await supabase.from("subjects").insert({ school_id: s.id, name: f.name, code: f.code || null, department_id: f.department_id || null });
    if (error) { setErr(error.message); return; }
    setF({ name: "", code: "", department_id: "" }); load();
  }
  async function del(id: string) {
    if (!confirm("Delete subject?")) return;
    await supabase.from("subjects").delete().eq("id", id); load();
  }

  return (
    <div>
      <p className="text-xs uppercase tracking-[0.3em] text-secondary">Academic</p>
      <h1 className="mt-2 font-serif text-4xl text-primary">Subjects</h1>
      <span className="my-4 block gold-rule" />
      <form onSubmit={add} className="mb-6 grid gap-2 rounded-sm border border-border bg-card p-4 sm:grid-cols-4">
        <input required placeholder="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm sm:col-span-2" />
        <input placeholder="Code" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        <select value={f.department_id} onChange={(e) => setF({ ...f, department_id: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm">
          <option value="">— Department —</option>
          {depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        {err && <p className="text-sm text-destructive sm:col-span-4">{err}</p>}
        <button className="rounded-sm bg-primary px-4 py-2 text-sm text-primary-foreground sm:col-span-4">Add subject</button>
      </form>
      <div className="rounded-sm border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-widest text-muted-foreground"><tr><th className="p-3">Name</th><th className="p-3">Code</th><th className="p-3">Department</th><th /></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id} className="border-t border-border"><td className="p-3">{r.name}</td><td className="p-3 text-muted-foreground">{r.code ?? "—"}</td><td className="p-3 text-muted-foreground">{r.departments?.name ?? "—"}</td>
              <td className="p-3 text-right"><button onClick={() => del(r.id)} className="text-xs text-destructive">Delete</button></td></tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
