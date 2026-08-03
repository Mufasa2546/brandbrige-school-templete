import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/portal/me-attendance")({
  component: MyAttendance,
});

function MyAttendance() {
  const [rows, setRows] = useState<any[]>([]);
  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const { data: me } = await supabase.from("students").select("id").eq("user_id", u.user.id).maybeSingle();
      if (!me) return;
      const { data } = await supabase.from("attendance").select("date, status, note").eq("student_id", me.id).order("date", { ascending: false }).limit(180);
      setRows(data ?? []);
    })();
  }, []);
  const summary = rows.reduce<Record<string, number>>((acc, r) => { acc[r.status] = (acc[r.status] ?? 0) + 1; return acc; }, {});
  return (
    <div>
      <p className="text-xs uppercase tracking-[0.3em] text-secondary">Academics</p>
      <h1 className="mt-2 font-serif text-4xl text-primary">My attendance</h1>
      <span className="my-4 block gold-rule" />
      <div className="mb-4 grid gap-3 sm:grid-cols-4">
        {["present","absent","late","excused"].map((k) => (
          <div key={k} className="rounded-sm border border-border bg-card p-4">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">{k}</p>
            <p className="mt-1 font-serif text-2xl text-primary">{summary[k] ?? 0}</p>
          </div>
        ))}
      </div>
      <div className="rounded-sm border border-border bg-card p-6">
        {rows.length === 0 ? <p className="text-muted-foreground">No records yet.</p> : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-widest text-muted-foreground"><tr><th className="pb-2">Date</th><th className="pb-2">Status</th><th className="pb-2">Note</th></tr></thead>
            <tbody>{rows.map((r, i) => (
              <tr key={i} className="border-t border-border"><td className="py-2">{r.date}</td><td className="py-2 capitalize">{r.status}</td><td className="py-2 text-muted-foreground">{r.note ?? ""}</td></tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </div>
  );
}
