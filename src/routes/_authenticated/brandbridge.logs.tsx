import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { LoadingBlock } from "@/components/ui/spinner";

export const Route = createFileRoute("/_authenticated/brandbridge/logs")({
  component: HqLogsPage,
});

type Log = { id: string; action: string; entity: string | null; school_id: string | null; user_id: string | null; created_at: string; metadata: any };

function HqLogsPage() {
  const [rows, setRows] = useState<Log[]>([]);
  const [schools, setSchools] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [{ data }, { data: s }] = await Promise.all([
        supabase.from("audit_logs").select("id, action, entity, school_id, user_id, created_at, metadata").order("created_at", { ascending: false }).limit(150),
        supabase.from("schools").select("id, name"),
      ]);
      setRows((data as Log[]) ?? []);
      setSchools(Object.fromEntries(((s as any[]) ?? []).map((x) => [x.id, x.name])));
      setLoading(false);
    })();
  }, []);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-accent">Operations</p>
        <h1 className="mt-1 font-serif text-3xl text-primary">Activity logs</h1>
        <p className="mt-2 text-sm text-muted-foreground">The 150 most recent platform-wide audit events.</p>
      </header>

      <div className="overflow-x-auto rounded-sm border border-border bg-card">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase tracking-widest text-muted-foreground">
            <tr>
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">School</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={4}><LoadingBlock className="py-6" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-muted-foreground">No activity recorded yet.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-border align-top">
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{new Date(r.created_at).toLocaleString()}</td>
                <td className="px-4 py-3">{r.action}</td>
                <td className="px-4 py-3 text-muted-foreground">{r.entity ?? "—"}</td>
                <td className="px-4 py-3">{r.school_id ? schools[r.school_id] ?? "—" : <span className="text-muted-foreground">Platform</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
