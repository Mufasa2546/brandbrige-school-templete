import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";

export const Route = createFileRoute("/_authenticated/admin/students")({
  component: StudentsAdmin,
});

type F = {
  student_number: string;
  admission_number: string;
  first_name: string;
  last_name: string;
  class_id: string;
  date_of_birth: string;
  gender: string;
  email: string;
  phone: string;
};

const empty: F = {
  student_number: "",
  admission_number: "",
  first_name: "",
  last_name: "",
  class_id: "",
  date_of_birth: "",
  gender: "",
  email: "",
  phone: "",
};

function StudentsAdmin() {
  const s = useSchool();
  const [rows, setRows] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [f, setF] = useState<F>(empty);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function load() {
    const [{ data: st }, { data: cs }] = await Promise.all([
      supabase.from("students").select("*, classes:classes(name)").eq("school_id", s.id).order("last_name"),
      supabase.from("classes").select("id,name").eq("school_id", s.id).order("name"),
    ]);
    setRows(st ?? []);
    setClasses(cs ?? []);
  }
  useEffect(() => {
    load();
  }, [s.id]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setOk(null);
    const { error } = await supabase.from("students").insert({
      school_id: s.id,
      student_number: f.student_number,
      admission_number: f.admission_number || f.student_number,
      first_name: f.first_name,
      last_name: f.last_name,
      class_id: f.class_id || null,
      date_of_birth: f.date_of_birth || null,
      gender: f.gender || null,
      email: f.email || null,
      phone: f.phone || null,
    });
    if (error) return setErr(error.message);
    setOk("Student added. They can now activate their account with their admission number.");
    setF(empty);
    load();
  }
  async function del(id: string) {
    if (!confirm("Delete student?")) return;
    await supabase.from("students").delete().eq("id", id);
    load();
  }

  const filtered = rows.filter((r) => {
    const t = q.toLowerCase();
    return (
      !t ||
      r.first_name?.toLowerCase().includes(t) ||
      r.last_name?.toLowerCase().includes(t) ||
      r.student_number?.toLowerCase().includes(t) ||
      r.admission_number?.toLowerCase().includes(t)
    );
  });

  return (
    <div>
      <p className="text-xs uppercase tracking-[0.3em] text-secondary">Academic</p>
      <h1 className="mt-2 font-serif text-4xl text-primary">Students</h1>
      <span className="my-4 block gold-rule" />

      <form onSubmit={add} className="mb-6 grid gap-2 rounded-sm border border-border bg-card p-4 sm:grid-cols-3">
        <input required placeholder="Student ID" value={f.student_number} onChange={(e) => setF({ ...f, student_number: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        <input required placeholder="Admission #" value={f.admission_number} onChange={(e) => setF({ ...f, admission_number: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        <select value={f.class_id} onChange={(e) => setF({ ...f, class_id: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm">
          <option value="">— Class —</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input required placeholder="First name" value={f.first_name} onChange={(e) => setF({ ...f, first_name: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        <input required placeholder="Last name" value={f.last_name} onChange={(e) => setF({ ...f, last_name: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        <select value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm">
          <option value="">— Gender —</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option>
        </select>
        <input type="date" placeholder="Date of birth" value={f.date_of_birth} onChange={(e) => setF({ ...f, date_of_birth: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        <input type="email" placeholder="Email (optional)" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        <input placeholder="Phone (optional)" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        {err && <p className="text-sm text-destructive sm:col-span-3">{err}</p>}
        {ok && <p className="text-sm text-primary sm:col-span-3">{ok}</p>}
        <button className="rounded-sm bg-primary px-4 py-2 text-sm text-primary-foreground sm:col-span-3">Add student</button>
      </form>

      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or admission #…" className="mb-3 w-full max-w-sm rounded-sm border border-input bg-background px-3 py-2 text-sm" />

      <div className="rounded-sm border border-border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-widest text-muted-foreground">
            <tr>
              <th className="p-3">Adm #</th>
              <th className="p-3">Student ID</th>
              <th className="p-3">Name</th>
              <th className="p-3">Class</th>
              <th className="p-3">Contact</th>
              <th className="p-3">Account</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className="border-t border-border">
                <td className="p-3">{r.admission_number ?? "—"}</td>
                <td className="p-3 text-muted-foreground">{r.student_number}</td>
                <td className="p-3">{r.last_name}, {r.first_name}</td>
                <td className="p-3 text-muted-foreground">{r.classes?.name ?? "—"}</td>
                <td className="p-3 text-xs text-muted-foreground">{r.email ?? r.phone ?? "—"}</td>
                <td className="p-3 text-xs">{r.user_id ? <span className="text-primary">Activated</span> : <span className="text-muted-foreground">Pending</span>}</td>
                <td className="p-3 text-right"><button onClick={() => del(r.id)} className="text-xs text-destructive">Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
