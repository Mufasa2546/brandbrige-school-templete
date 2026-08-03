import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";
import { adminSendPasswordReset } from "@/lib/password-reset.functions";

export const Route = createFileRoute("/_authenticated/admin/parents")({
  component: ParentsAdmin,
});

type F = { student_id: string; full_name: string; email: string; phone: string; national_id: string; relationship: string; is_primary: boolean };
const empty: F = { student_id: "", full_name: "", email: "", phone: "", national_id: "", relationship: "parent", is_primary: false };

function ParentsAdmin() {
  const s = useSchool();
  const sendReset = useServerFn(adminSendPasswordReset);
  const [rows, setRows] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [f, setF] = useState<F>(empty);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [resetBusy, setResetBusy] = useState<string | null>(null);

  async function forceReset(email: string) {
    if (!email) return;
    setResetBusy(email);
    try {
      await sendReset({ data: { school_id: s.id, target_email: email, redirect_to: `${window.location.origin}/reset-password` } });
      setOk(`Password reset email sent to ${email} (if the account exists).`);
    } catch (e: any) {
      setErr(e.message ?? "Failed to send reset email.");
    } finally {
      setResetBusy(null);
    }
  }

  async function load() {
    const [{ data: g }, { data: st }] = await Promise.all([
      supabase.from("guardians").select("*, students:students(first_name, last_name, admission_number)").eq("school_id", s.id).order("created_at", { ascending: false }),
      supabase.from("students").select("id, first_name, last_name, admission_number").eq("school_id", s.id).order("last_name"),
    ]);
    setRows(g ?? []);
    setStudents(st ?? []);
  }
  useEffect(() => { load(); }, [s.id]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setErr(null); setOk(null);
    if (!f.student_id) return setErr("Select a student.");
    if (!f.email && !f.phone) return setErr("Provide an email or phone so the parent can activate.");
    const { error } = await supabase.from("guardians").insert({
      school_id: s.id,
      student_id: f.student_id,
      full_name: f.full_name,
      email: f.email || null,
      phone: f.phone || null,
      national_id: f.national_id || null,
      relationship: f.relationship || null,
      is_primary: f.is_primary,
    });
    if (error) return setErr(error.message);
    setOk("Parent contact recorded. They can now activate their account using the student admission number and this email or phone.");
    setF(empty); load();
  }
  async function del(id: string) {
    if (!confirm("Delete parent contact?")) return;
    await supabase.from("guardians").delete().eq("id", id); load();
  }

  const filtered = rows.filter((r) => {
    const t = q.toLowerCase();
    return !t || r.full_name?.toLowerCase().includes(t) || r.email?.toLowerCase().includes(t) || r.phone?.toLowerCase().includes(t) || r.students?.last_name?.toLowerCase().includes(t);
  });

  return (
    <div>
      <p className="text-xs uppercase tracking-[0.3em] text-secondary">People</p>
      <h1 className="mt-2 font-serif text-4xl text-primary">Parents & guardians</h1>
      <span className="my-4 block gold-rule" />

      <form onSubmit={add} className="mb-6 grid gap-2 rounded-sm border border-border bg-card p-4 sm:grid-cols-3">
        <select required value={f.student_id} onChange={(e) => setF({ ...f, student_id: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm sm:col-span-3">
          <option value="">— Link to student —</option>
          {students.map((st) => <option key={st.id} value={st.id}>{st.last_name}, {st.first_name} ({st.admission_number ?? "—"})</option>)}
        </select>
        <input required placeholder="Full name" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        <input type="email" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        <input placeholder="Phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        <input placeholder="National ID (optional)" value={f.national_id} onChange={(e) => setF({ ...f, national_id: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        <select value={f.relationship} onChange={(e) => setF({ ...f, relationship: e.target.value })} className="rounded-sm border border-input bg-background px-3 py-2 text-sm">
          <option value="parent">Parent</option><option value="mother">Mother</option><option value="father">Father</option><option value="guardian">Guardian</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-muted-foreground"><input type="checkbox" checked={f.is_primary} onChange={(e) => setF({ ...f, is_primary: e.target.checked })} /> Primary contact</label>
        {err && <p className="text-sm text-destructive sm:col-span-3">{err}</p>}
        {ok && <p className="text-sm text-primary sm:col-span-3">{ok}</p>}
        <button className="rounded-sm bg-primary px-4 py-2 text-sm text-primary-foreground sm:col-span-3">Add parent contact</button>
      </form>

      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="mb-3 w-full max-w-sm rounded-sm border border-input bg-background px-3 py-2 text-sm" />

      <div className="rounded-sm border border-border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-widest text-muted-foreground"><tr><th className="p-3">Parent</th><th className="p-3">Student</th><th className="p-3">Contact</th><th className="p-3">Relationship</th><th className="p-3">Account</th><th /></tr></thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className="border-t border-border">
                <td className="p-3">{r.full_name ?? "—"}</td>
                <td className="p-3 text-muted-foreground">{r.students ? `${r.students.last_name}, ${r.students.first_name} (${r.students.admission_number ?? "—"})` : "—"}</td>
                <td className="p-3 text-xs text-muted-foreground">{r.email ?? "—"}<br />{r.phone ?? ""}</td>
                <td className="p-3 text-muted-foreground">{r.relationship ?? "—"}{r.is_primary && " · Primary"}</td>
                <td className="p-3 text-xs">{r.parent_user_id ? <span className="text-primary">Activated</span> : <span className="text-muted-foreground">Pending</span>}</td>
                <td className="p-3 text-right space-x-2">
                  {r.email && r.parent_user_id && (
                    <button
                      onClick={() => forceReset(r.email)}
                      disabled={resetBusy === r.email}
                      className="text-xs text-accent hover:underline disabled:opacity-60"
                    >
                      {resetBusy === r.email ? "Sending…" : "Send reset link"}
                    </button>
                  )}
                  <button onClick={() => del(r.id)} className="text-xs text-destructive">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
