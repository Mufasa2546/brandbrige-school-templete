import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { LoadingBlock } from "@/components/ui/spinner";

export const Route = createFileRoute("/_authenticated/brandbridge/domains")({
  component: HqDomainsPage,
});

type DomainRow = {
  id: string; school_id: string; domain: string; kind: string; is_primary: boolean;
  verified: boolean; ssl_status: string; created_at: string;
};

function HqDomainsPage() {
  const [rows, setRows] = useState<DomainRow[]>([]);
  const [schools, setSchools] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [{ data: d }, { data: s }] = await Promise.all([
        supabase.from("school_domains").select("id, school_id, domain, kind, is_primary, verified, ssl_status, created_at").order("created_at", { ascending: false }),
        supabase.from("schools").select("id, name"),
      ]);
      setRows((d as DomainRow[]) ?? []);
      setSchools(Object.fromEntries(((s as any[]) ?? []).map((x) => [x.id, x.name])));
      setLoading(false);
    })();
  }, []);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-accent">Commercial</p>
        <h1 className="mt-1 font-serif text-3xl text-primary">Domains</h1>
        <p className="mt-2 text-sm text-muted-foreground">Every subdomain and custom domain connected to the platform.</p>
      </header>

      <div className="overflow-x-auto rounded-sm border border-border bg-card">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase tracking-widest text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Domain</th>
              <th className="px-4 py-3">School</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Verified</th>
              <th className="px-4 py-3">SSL</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={5}><LoadingBlock className="py-6" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-muted-foreground">No domains connected yet.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-border">
                <td className="px-4 py-3">
                  <a href={`https://${r.domain}`} target="_blank" rel="noreferrer" className="text-primary underline-offset-2 hover:underline">{r.domain}</a>
                  {r.is_primary && <span className="ml-2 rounded-sm bg-accent/15 px-1.5 py-0.5 text-[10px] uppercase tracking-widest text-accent">Primary</span>}
                </td>
                <td className="px-4 py-3">{schools[r.school_id] ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{r.kind}</td>
                <td className="px-4 py-3">{r.verified ? "Verified" : <span className="text-muted-foreground">Pending</span>}</td>
                <td className="px-4 py-3 text-muted-foreground">{r.ssl_status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">Manage DNS records, verification and SSL for a specific school from its school detail page.</p>
    </div>
  );
}
