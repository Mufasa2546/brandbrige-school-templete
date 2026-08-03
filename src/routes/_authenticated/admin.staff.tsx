import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";
import { adminCreateTeacher, adminCreateStaff } from "@/lib/user-mgmt.functions";

export const Route = createFileRoute("/_authenticated/admin/staff")({
  component: StaffAdmin,
});

const STAFF_ROLES = [
  "school_admin",
  "school_editor",
  "principal",
  "deputy_principal",
  "registrar",
  "finance_officer",
  "accounts_clerk",
  "admissions_officer",
  "librarian",
  "sports_director",
  "hostel_master",
  "clinic_nurse",
  "guidance_counsellor",
] as const;
type StaffRole = (typeof STAFF_ROLES)[number];

function genPass() {
  return Math.random().toString(36).slice(2, 6) + Math.random().toString(36).slice(2, 6).toUpperCase() + "!";
}

function StaffAdmin() {
  const s = useSchool();
  const createTeacher = useServerFn(adminCreateTeacher);
  const createStaff = useServerFn(adminCreateStaff);
  const [rows, setRows] = useState<any[]>([]);
  const [depts, setDepts] = useState<any[]>([]);
  const [tab, setTab] = useState<"teacher" | "staff">("teacher");
  const [f, setF] = useState({
    employee_number: "",
    full_name: "",
    email: "",
    phone: "",
    department_id: "",
    role_title: "",
    teacher_role: "teacher" as "teacher" | "class_teacher" | "head_of_department",
    staff_role: "registrar" as StaffRole,
  });
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const [{ data: st }, { data: d }] = await Promise.all([
      supabase.from("staff").select("*, departments:departments(name)").eq("school_id", s.id).order("name"),
      supabase.from("departments").select("id, name").eq("school_id", s.id).order("name"),
    ]);
    setRows(st ?? []);
    setDepts(d ?? []);
  }
  useEffect(() => { load(); }, [s.id]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null); setOk(null); setBusy(true);
    const tempPassword = genPass();
    try {
      const base = {
        school_id: s.id,
        employee_number: f.employee_number,
        full_name: f.full_name,
        email: f.email,
        phone: f.phone || undefined,
        department_id: f.department_id || undefined,
        role_title: f.role_title || undefined,
        temp_password: tempPassword,
      };
      if (tab === "teacher") {
        await createTeacher({ data: { ...base, role: f.teacher_role } });
      } else {
        await createStaff({ data: { ...base, role: f.staff_role } });
      }
      setOk(`Account created. Temporary password: ${tempPassword} — share it privately with the user.`);
      setF({ ...f, employee_number: "", full_name: "", email: "", phone: "", department_id: "", role_title: "" });
      load();
    } catch (e: any) {
      setErr(e.message ?? "Failed to create account.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="text-xs uppercase tracking-[0.3em] text-secondary">People</p>
      <h1 className="mt-2 font-serif text-4xl text-primary">Teachers & staff</h1>
      <span className="my-4 block gold-rule" />

      <div className="mb-4 inline-flex gap-1 rounded-sm border border-border p-1 text-xs">
        {(["teacher", "staff"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-sm px-3 py-1.5 uppercase tracking-widest ${tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
            {t === "teacher" ? "New teacher" : "New staff"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mb-6 grid gap-2 rounded-sm border border-border bg-card p-4 sm:grid-cols-3">
        <input required placeholder="Employee #" value={f.employee_number} onChange={(e) => setF({ ...f, employee_number: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        <input required placeholder="Full name" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        <input required type="email" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        <input placeholder="Phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        <select value={f.department_id} onChange={(e) => setF({ ...f, department_id: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm">
          <option value="">— Department —</option>
          {depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <input placeholder="Role title (e.g. Maths teacher)" value={f.role_title} onChange={(e) => setF({ ...f, role_title: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        {tab === "teacher" ? (
          <select value={f.teacher_role} onChange={(e) => setF({ ...f, teacher_role: e.target.value as any })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm sm:col-span-3">
            <option value="teacher">Teacher</option>
            <option value="class_teacher">Class teacher</option>
            <option value="head_of_department">Head of department</option>
          </select>
        ) : (
          <select value={f.staff_role} onChange={(e) => setF({ ...f, staff_role: e.target.value as StaffRole })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm sm:col-span-3">
            {STAFF_ROLES.map((r) => <option key={r} value={r}>{r.replace(/_/g, " ")}</option>)}
          </select>
        )}
        {err && <p className="text-sm text-destructive sm:col-span-3">{err}</p>}
        {ok && <p className="text-sm text-primary sm:col-span-3">{ok}</p>}
        <button disabled={busy} className="rounded-sm bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-60 sm:col-span-3">
          {busy ? "Creating…" : `Create ${tab === "teacher" ? "teacher" : "staff"} account`}
        </button>
      </form>

      <div className="rounded-sm border border-border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-widest text-muted-foreground"><tr><th className="p-3">Emp #</th><th className="p-3">Name</th><th className="p-3">Role</th><th className="p-3">Department</th><th className="p-3">Contact</th><th className="p-3">Type</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-border">
                <td className="p-3 text-muted-foreground">{r.employee_number ?? "—"}</td>
                <td className="p-3">{r.name}</td>
                <td className="p-3 text-muted-foreground">{r.role_title ?? r.title ?? "—"}</td>
                <td className="p-3 text-muted-foreground">{r.departments?.name ?? "—"}</td>
                <td className="p-3 text-xs text-muted-foreground">{r.email ?? "—"}<br />{r.phone ?? ""}</td>
                <td className="p-3 text-xs uppercase tracking-widest text-muted-foreground">{r.staff_type ?? "staff"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
