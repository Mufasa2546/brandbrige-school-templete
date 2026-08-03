import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Search } from "lucide-react";
import { LoadingBlock } from "@/components/ui/spinner";

export const Route = createFileRoute("/_authenticated/brandbridge/users")({
  component: HqUsersPage,
});

type Row = { user_id: string; role: string; school_id: string | null; created_at: string; name: string | null; school: string | null };

function HqUsersPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [{ data: roles }, { data: profiles }, { data: schools }] = await Promise.all([
        supabase.from("user_roles").select("user_id, role, school_id, created_at").order("created_at", { ascending: false }).limit(500),
        supabase.from("profiles").select("id, full_name"),
        supabase.from("schools").select("id, name"),
      ]);
      const nameById = new Map((profiles ?? []).map((p: any) => [p.id, p.full_name]));
      const schoolById = new Map((schools ?? []).map((s: any) => [s.id, s.name]));
      setRows((roles ?? []).map((r: any) => ({
        user_id: r.user_id,
        role: r.role,
        school_id: r.school_id,
        created_at: r.created_at,
        name: nameById.get(r.user_id) ?? null,
        school: r.school_id ? schoolById.get(r.school_id) ?? null : null,
      })));
      setLoading(false);
    })();
  }, []);

  const filtered = rows.filter((r) => {
    const s = q.trim().toLowerCase();
    if (!s) return true;
    return (r.name ?? "").toLowerCase().includes(s) || r.role.includes(s) || (r.school ?? "").toLowerCase().includes(s);
  });

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-accent">Platform</p>
        <h1 className="mt-1 font-serif text-3xl text-primary">Users &amp; roles</h1>
        <p className="mt-2 text-sm text-muted-foreground">Every role grant across all tenant schools.</p>
      </header>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name, role or school"
          className="w-full rounded-sm border border-input bg-background py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      <div className="overflow-x-auto rounded-sm border border-border bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase tracking-widest text-muted-foreground">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">School</th>
              <th className="px-4 py-3">Granted</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={4}><LoadingBlock className="py-6" /></td></tr>}
            {!loading && filtered.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-muted-foreground">No users found.</td></tr>}
            {filtered.map((r, i) => (
              <tr key={`${r.user_id}-${r.role}-${i}`} className="border-t border-border">
                <td className="px-4 py-3">{r.name ?? <span className="text-muted-foreground">Unnamed user</span>}</td>
                <td className="px-4 py-3"><span className="rounded-sm bg-muted px-2 py-0.5 text-xs">{r.role}</span></td>
                <td className="px-4 py-3">{r.school ?? <span className="text-muted-foreground">Platform-wide</span>}</td>
                <td className="px-4 py-3 text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
