import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/brandbridge/support")({
  component: HqSupportPage,
});

type Lead = { id: string; kind: string; full_name: string; school_name: string | null; email: string; message: string | null; status: string; created_at: string };

function HqSupportPage() {
  const [rows, setRows] = useState<Lead[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  async function load() {
    const { data } = await supabase
      .from("platform_leads")
      .select("id, kind, full_name, school_name, email, message, status, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    setRows((data as Lead[]) ?? []);
  }
  useEffect(() => { load(); }, []);

  async function setStatus(id: string, status: string) {
    setBusy(id);
    await supabase.from("platform_leads").update({ status }).eq("id", id);
    setBusy(null);
    load();
  }

  const open = rows.filter((r) => r.status !== "closed");

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-accent">Operations</p>
        <h1 className="mt-1 font-serif text-3xl text-primary">Support tickets</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Enquiries and support requests raised from the platform website. Demo bookings live in{" "}
          <Link to="/brandbridge/leads" className="text-primary underline-offset-2 hover:underline">Demo requests</Link>.
        </p>
      </header>

      <div className="space-y-3">
        {open.length === 0 && <p className="rounded-sm border border-border bg-card px-4 py-6 text-sm text-muted-foreground">No open tickets.</p>}
        {open.map((r) => (
          <article key={r.id} className="rounded-sm border border-border bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-foreground">{r.full_name} <span className="text-xs text-muted-foreground">· {r.kind}</span></p>
                <p className="truncate text-xs text-muted-foreground">{r.school_name ? `${r.school_name} · ` : ""}{r.email}</p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button onClick={() => setStatus(r.id, "in_progress")} disabled={busy === r.id} className="min-h-9 rounded-sm border border-input px-3 text-xs hover:bg-muted">In progress</button>
                <button onClick={() => setStatus(r.id, "closed")} disabled={busy === r.id} className="min-h-9 rounded-sm bg-primary px-3 text-xs text-primary-foreground hover:brightness-110">Close</button>
              </div>
            </div>
            {r.message && <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{r.message}</p>}
            <p className="mt-3 text-[11px] uppercase tracking-widest text-muted-foreground">{r.status} · {new Date(r.created_at).toLocaleString()}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
