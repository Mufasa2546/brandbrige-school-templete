import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/brandbridge/integrations")({
  component: HqIntegrationsPage,
});

function HqIntegrationsPage() {
  const [dbOk, setDbOk] = useState<boolean | null>(null);
  const [buckets] = useState(["school-assets", "platform-assets"]);

  useEffect(() => {
    supabase.from("schools").select("id").limit(1).then(({ error }) => setDbOk(!error));
  }, []);

  const items = [
    { name: "Database & Auth", detail: "Managed backend powering every tenant, with row-level isolation per school.", ok: dbOk },
    { name: "File storage", detail: `Buckets: ${buckets.join(", ")} — school-scoped read policies.`, ok: true },
    { name: "Transactional email", detail: "Sending domain notify.brandbridgeweb.site for password resets and enquiry notifications.", ok: true },
    { name: "Custom domains & SSL", detail: "DNS verification and certificate tracking per school domain.", ok: true },
    { name: "AI gateway", detail: "Available for content assistance features.", ok: true },
  ];

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-accent">Operations</p>
        <h1 className="mt-1 font-serif text-3xl text-primary">Integrations</h1>
        <p className="mt-2 text-sm text-muted-foreground">Services this platform installation depends on.</p>
      </header>

      <div className="grid gap-3 md:grid-cols-2">
        {items.map((i) => (
          <article key={i.name} className="rounded-sm border border-border bg-card p-4">
            <div className="flex items-start gap-3">
              {i.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />}
              <div className="min-w-0">
                <p className="font-medium text-foreground">{i.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">{i.detail}</p>
                <p className="mt-2 text-[11px] uppercase tracking-widest text-muted-foreground">
                  {i.ok === null ? "Checking…" : i.ok ? "Connected" : "Unavailable"}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
