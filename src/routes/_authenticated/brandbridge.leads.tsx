import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Loader2, Mail, MessageCircle, Phone, RotateCw } from "lucide-react";
import { LoadingBlock } from "@/components/ui/spinner";

export const Route = createFileRoute("/_authenticated/brandbridge/leads")({
  component: LeadsPage,
});

type Lead = {
  id: string;
  kind: string;
  full_name: string;
  school_name: string | null;
  position: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string;
  student_count: number | null;
  city: string | null;
  preferred_date: string | null;
  preferred_time: string | null;
  package: string | null;
  message: string | null;
  status: string;
  created_at: string;
};

const STATUSES = ["new", "contacted", "scheduled", "won", "lost"];

function LeadsPage() {
  const [allowed, setAllowed] = useState<null | boolean>(null);
  const [rows, setRows] = useState<Lead[]>([]);
  const [filter, setFilter] = useState<"all" | "demo" | "package">("all");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) { setAllowed(false); return; }
      const { data: r } = await supabase.from("user_roles").select("role").eq("user_id", u.user.id).eq("role", "super_admin").maybeSingle();
      setAllowed(!!r);
      if (r) load();
    })();
  }, []);

  async function load() {
    setBusy(true);
    const { data } = await supabase.from("platform_leads").select("*").order("created_at", { ascending: false }).limit(300);
    setRows((data as Lead[]) ?? []);
    setBusy(false);
  }

  async function setStatus(id: string, status: string) {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, status } : r)));
    await supabase.from("platform_leads").update({ status }).eq("id", id);
  }

  if (allowed === null) return <LoadingBlock className="py-16" />;
  if (!allowed) return <div className="container-page py-16 text-sm text-destructive">Super admin access required.</div>;

  const list = rows.filter((r) => filter === "all" || r.kind === filter);

  return (
    <div className="container-page py-8">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h1 className="truncate font-serif text-2xl text-primary sm:text-3xl">Demo requests &amp; enquiries</h1>
          <p className="mt-1 text-xs uppercase tracking-widest text-muted-foreground">{list.length} record(s)</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link to="/brandbridge" className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-border px-3 py-2 text-xs uppercase tracking-widest text-foreground/80 hover:bg-muted">
            <ArrowLeft className="h-4 w-4" /> Schools
          </Link>
          <button type="button" onClick={load} className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-border px-3 py-2 text-xs uppercase tracking-widest text-foreground/80 hover:bg-muted">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCw className="h-4 w-4" />} Refresh
          </button>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {(["all", "demo", "package"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`min-h-9 rounded-sm border px-3 py-1.5 text-xs uppercase tracking-widest ${filter === f ? "border-accent bg-accent/10 text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}
          >
            {f === "all" ? "All" : f === "demo" ? "Demo requests" : "Package enquiries"}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-4">
        {list.length === 0 && <p className="text-sm text-muted-foreground">No enquiries yet.</p>}
        {list.map((r) => (
          <article key={r.id} className="rounded-sm border border-border bg-card p-5">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <h2 className="truncate font-serif text-xl text-primary">{r.full_name}</h2>
                <p className="mt-0.5 truncate text-xs uppercase tracking-widest text-muted-foreground">
                  {[r.school_name, r.position, r.city].filter(Boolean).join(" · ") || "—"}
                </p>
              </div>
              <span className="shrink-0 rounded-sm border border-accent/50 px-2 py-1 text-[10px] uppercase tracking-widest text-accent">
                {r.kind === "package" ? r.package || "Package" : "Demo"}
              </span>
            </div>

            <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
              <Row label="Email" value={r.email} />
              <Row label="Phone" value={r.phone} />
              <Row label="WhatsApp" value={r.whatsapp} />
              <Row label="Students" value={r.student_count?.toString() ?? null} />
              <Row label="Preferred date" value={r.preferred_date} />
              <Row label="Preferred time" value={r.preferred_time} />
              <Row label="Received" value={new Date(r.created_at).toLocaleString()} />
            </dl>

            {r.message && <p className="mt-3 rounded-sm bg-muted/60 p-3 text-sm text-foreground/80">{r.message}</p>}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <a href={`mailto:${r.email}`} className="inline-flex min-h-10 items-center gap-2 rounded-sm border border-border px-3 py-1.5 text-xs uppercase tracking-widest hover:bg-muted"><Mail className="h-4 w-4" /> Email</a>
              {r.phone && <a href={`tel:${r.phone}`} className="inline-flex min-h-10 items-center gap-2 rounded-sm border border-border px-3 py-1.5 text-xs uppercase tracking-widest hover:bg-muted"><Phone className="h-4 w-4" /> Call</a>}
              {(r.whatsapp || r.phone) && (
                <a href={`https://wa.me/${(r.whatsapp || r.phone || "").replace(/[^\d]/g, "")}`} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-sm border border-border px-3 py-1.5 text-xs uppercase tracking-widest hover:bg-muted">
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </a>
              )}
              <select
                value={r.status}
                onChange={(e) => setStatus(r.id, e.target.value)}
                className="min-h-10 rounded-sm border border-border bg-background px-2 py-1.5 text-xs uppercase tracking-widest"
              >
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-2">
      <dt className="text-xs uppercase tracking-widest text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-foreground/85">{value}</dd>
    </div>
  );
}
