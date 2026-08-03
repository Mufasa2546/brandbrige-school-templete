import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  ExternalLink, LogIn, Settings, Users, CreditCard, Globe, Palette, Layers,
  Database, Wrench, Copy, Download, Pause, Play, Trash2, ChevronRight, LayoutDashboard,
  Search, Building2, RotateCw, Home,
} from "lucide-react";
import { schoolPublicUrl, platformPublicUrl, setImpersonation, clearImpersonation } from "@/lib/tenant-switch";
import { useTenantContext } from "@/lib/school-hook";
import { ValidatedImage } from "@/components/site/ValidatedImage";
import { LoadingBlock } from "@/components/ui/spinner";

export const Route = createFileRoute("/_authenticated/brandbridge/")({
  component: SchoolsManagement,
});

type School = {
  id: string;
  slug: string;
  name: string;
  short_name: string | null;
  logo_url: string | null;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  status: "active" | "suspended" | "pending";
  subscription_tier: string;
  city: string | null;
  country: string | null;
  subdomain: string | null;
  created_at: string;
};

type Counts = { students: number; staff: number; users: number };

function SchoolsManagement() {
  const tenant = useTenantContext();
  const [ok, setOk] = useState<null | boolean>(null);
  const [schools, setSchools] = useState<School[]>([]);
  const [countsById, setCountsById] = useState<Record<string, Counts>>({});
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | School["status"]>("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) { setOk(false); return; }
      const { data: r } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id).eq("role", "super_admin").maybeSingle();
      setOk(!!r);
      if (r) load();
    })();
  }, []);

  async function load() {
    const { data } = await supabase
      .from("schools")
      .select("id, slug, name, short_name, logo_url, primary_color, secondary_color, accent_color, status, subscription_tier, city, country, subdomain, created_at")
      .order("created_at", { ascending: false });
    const list = (data as School[]) ?? [];
    setSchools(list);

    // Fetch counts in parallel
    const counts: Record<string, Counts> = {};
    await Promise.all(list.map(async (s) => {
      const [st, sf, ur] = await Promise.all([
        supabase.from("students").select("id", { count: "exact", head: true }).eq("school_id", s.id),
        supabase.from("staff").select("id", { count: "exact", head: true }).eq("school_id", s.id),
        supabase.from("user_roles").select("id", { count: "exact", head: true }).eq("school_id", s.id),
      ]);
      counts[s.id] = { students: st.count ?? 0, staff: sf.count ?? 0, users: ur.count ?? 0 };
    }));
    setCountsById(counts);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return schools.filter((s) => {
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.slug.toLowerCase().includes(q) || (s.city ?? "").toLowerCase().includes(q);
    });
  }, [schools, query, statusFilter]);

  async function audit(school_id: string, action: string, metadata?: Record<string, unknown>) {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    await supabase.from("audit_logs").insert({
      user_id: data.user.id, school_id, action, entity: "schools", entity_id: school_id, metadata: (metadata ?? {}) as any,
    });
  }

  async function openSchool(s: School) {
    setBusy(s.id + ":open");
    await audit(s.id, "tenant_switch_open");
    await tenant.switchTenant(s, "/");
    setBusy(null);
  }

  async function loginAsAdmin(s: School) {
    setBusy(s.id + ":impersonate");
    setImpersonation({ school_id: s.id, slug: s.slug, name: s.name });
    await audit(s.id, "impersonate_admin_start", { impersonate: true });
    await tenant.switchTenant(s, "/admin");
    setBusy(null);
  }

  async function openAdmin(s: School) {
    setBusy(s.id + ":admin");
    await audit(s.id, "tenant_switch_admin");
    await tenant.switchTenant(s, "/admin");
    setBusy(null);
  }

  function viewWebsite(s: School) {
    audit(s.id, "view_public_site");
    window.open(schoolPublicUrl(s.subdomain || s.slug), "_blank");
  }

  async function setStatus(s: School, status: School["status"]) {
    const verb = status === "active" ? "activate" : "suspend";
    if (!confirm(`${verb === "activate" ? "Activate" : "Suspend"} ${s.name}?`)) return;
    setBusy(s.id + ":" + verb);
    const { error } = await supabase.from("schools").update({ status }).eq("id", s.id);
    setBusy(null);
    if (error) { setNotice(error.message); return; }
    await audit(s.id, verb === "activate" ? "school_activate" : "school_suspend");
    setNotice(`${s.name} ${verb === "activate" ? "activated" : "suspended"}.`);
    load();
  }

  async function deleteSchool(s: School) {
    if (!confirm(`Delete ${s.name}? This removes the school record and cannot be undone. Content will be orphaned.`)) return;
    const typed = window.prompt(`Type the school slug (${s.slug}) to confirm delete:`);
    if (typed !== s.slug) { setNotice("Delete cancelled — slug did not match."); return; }
    setBusy(s.id + ":delete");
    const { error } = await supabase.from("schools").delete().eq("id", s.id);
    setBusy(null);
    if (error) { setNotice(error.message); return; }
    await audit(s.id, "school_delete", { slug: s.slug });
    setNotice(`${s.name} deleted.`);
    load();
  }

  async function backupSchool(s: School) {
    setBusy(s.id + ":backup");
    try {
      const tables = ["schools", "school_domains", "departments", "staff", "students", "classes", "subjects", "news", "events", "gallery_images", "documents", "testimonials", "announcements", "pages"];
      const dump: Record<string, unknown> = { generated_at: new Date().toISOString(), school_id: s.id };
      for (const t of tables) {
        const { data } = await (supabase as any).from(t).select("*").eq(t === "schools" ? "id" : "school_id", s.id);
        dump[t] = data ?? [];
      }
      const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${s.slug}-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      await audit(s.id, "school_backup");
      setNotice(`Backup for ${s.name} downloaded.`);
    } finally { setBusy(null); }
  }

  async function cloneSchool(s: School) {
    const newName = window.prompt(`Clone "${s.name}" as (new name):`, `${s.name} (Copy)`);
    if (!newName) return;
    const newSlug = window.prompt("New slug:", `${s.slug}-copy`);
    if (!newSlug) return;
    setBusy(s.id + ":clone");
    try {
      const { data: full } = await supabase.from("schools").select("*").eq("id", s.id).single();
      if (!full) throw new Error("Source school not found");
      const clone: any = { ...full };
      delete clone.id; delete clone.created_at; delete clone.updated_at;
      clone.name = newName; clone.slug = newSlug; clone.subdomain = newSlug; clone.status = "pending";
      const { error } = await supabase.from("schools").insert(clone);
      if (error) throw error;
      await audit(s.id, "school_clone", { new_slug: newSlug });
      setNotice(`Cloned as ${newName}.`);
      load();
    } catch (e: any) {
      setNotice(e?.message ?? "Clone failed.");
    } finally { setBusy(null); }
  }

  async function repairDatabase(s: School) {
    setBusy(s.id + ":repair");
    try {
      // Ensure there's a current academic year & term
      const { data: yr } = await supabase.from("academic_years").select("id").eq("school_id", s.id).eq("is_current", true).maybeSingle();
      if (!yr) {
        const year = new Date().getFullYear();
        await supabase.from("academic_years").insert({ school_id: s.id, name: `${year}`, start_date: `${year}-01-15`, end_date: `${year}-12-05`, is_current: true });
      }
      await audit(s.id, "school_repair_db");
      setNotice(`Database checks completed for ${s.name}.`);
    } catch (e: any) {
      setNotice(e?.message ?? "Repair failed.");
    } finally { setBusy(null); }
  }

  if (ok === null) return <LoadingBlock />;
  if (!ok) return (
    <div className="p-10">
      <h1 className="font-serif text-3xl text-primary">Restricted</h1>
      <p className="mt-2 text-muted-foreground">You need super admin access to view Brandbridge HQ.</p>
      <Link to="/admin" className="mt-4 inline-block text-secondary">← Back to admin</Link>
    </div>
  );

  return (
    <div className="">
      <header className="border-b border-border bg-primary p-5 text-primary-foreground md:p-8">
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-start">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.3em] text-accent">Brandbridge</p>
            <h1 className="mt-1 truncate font-serif text-3xl md:text-4xl">Schools Management</h1>
            <p className="mt-1 text-sm text-primary-foreground/70">
              {schools.length} school{schools.length === 1 ? "" : "s"} · Manage tenants, branding, subscriptions, and impersonation.
            </p>
            <span className="mt-4 block gold-rule" />
          </div>
          <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 xl:w-auto xl:grid-flow-col xl:auto-cols-max xl:grid-cols-none">
            <button
              onClick={async () => {
                // Fully exit tenant mode before hard navigation. Do not call tenant.clearTenant()
                // here because its internal router navigation can briefly re-resolve the selected
                // school on preview hosts before the final platform navigation happens.
                try { await clearImpersonation(); } catch { /* non-fatal */ }
                window.location.replace(platformPublicUrl());
              }}
              className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-sm border border-accent/60 bg-primary/40 px-3 py-2 text-center text-xs uppercase tracking-widest text-accent hover:bg-primary/60"
            >
              <Home className="h-3.5 w-3.5" /> Back to Platform
            </button>
            {tenant.school ? (
              <button
                onClick={() => {
                  const activeSchool = tenant.school;
                  if (!activeSchool) return;
                  window.open(schoolPublicUrl(activeSchool.subdomain || activeSchool.slug), "_blank", "noopener");
                }}
                className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-sm border border-accent/60 bg-primary/40 px-3 py-2 text-center text-xs uppercase tracking-widest text-accent hover:bg-primary/60"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Open School Website
              </button>
            ) : null}
            <Link to="/brandbridge/leads" className="inline-flex min-h-11 min-w-0 items-center justify-center rounded-sm border border-accent/60 bg-primary/40 px-3 py-2 text-center text-xs uppercase tracking-widest text-accent hover:bg-primary/60">Demo requests</Link>
            <Link to="/brandbridge/platform-settings" className="inline-flex min-h-11 min-w-0 items-center justify-center rounded-sm border border-accent/60 bg-primary/40 px-3 py-2 text-center text-xs uppercase tracking-widest text-accent hover:bg-primary/60">Platform settings</Link>
            <Link to="/brandbridge/new" className="inline-flex min-h-11 min-w-0 items-center justify-center rounded-sm bg-accent px-4 py-2 text-center text-sm font-semibold text-primary hover:bg-accent/90">+ New school</Link>
            <button onClick={load} className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-sm border border-accent/60 bg-primary/40 px-3 py-2 text-center text-xs uppercase tracking-widest text-accent hover:bg-primary/60">
              <RotateCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>

        </div>
      </header>

      <div className="border-b border-border bg-card/60 px-6 py-4 md:px-8">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="relative min-w-0">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search schools by name, slug, city…"
              className="w-full rounded-sm border border-input bg-background py-2 pl-8 pr-3 text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="w-full rounded-sm border border-input bg-background px-3 py-2 text-sm sm:w-auto"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="pending">Pending</option>
          </select>
        </div>
        {notice && <p className="mt-3 rounded-sm border border-accent/50 bg-accent/10 px-3 py-2 text-sm text-primary">{notice}</p>}
      </div>

      <div className="grid gap-4 p-4 sm:p-6 md:p-8 lg:grid-cols-2">
        {filtered.length === 0 ? (
          <div className="col-span-full rounded-sm border border-dashed border-border bg-card p-10 text-center">
            <Building2 className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 text-sm text-muted-foreground">No schools match your filters.</p>
          </div>
        ) : filtered.map((s) => (
          <SchoolCard
            key={s.id}
            school={s}
            counts={countsById[s.id]}
            busy={busy}
            onOpen={openSchool}
            onLoginAdmin={loginAsAdmin}
            onOpenAdmin={openAdmin}
            onViewSite={viewWebsite}
            onSuspend={(sc) => setStatus(sc, "suspended")}
            onActivate={(sc) => setStatus(sc, "active")}
            onDelete={deleteSchool}
            onBackup={backupSchool}
            onClone={cloneSchool}
            onRepair={repairDatabase}
          />
        ))}
      </div>
    </div>
  );
}

function SchoolCard({
  school: s, counts, busy,
  onOpen, onLoginAdmin, onOpenAdmin, onViewSite,
  onSuspend, onActivate, onDelete, onBackup, onClone, onRepair,
}: {
  school: School;
  counts?: Counts;
  busy: string | null;
  onOpen: (s: School) => void;
  onLoginAdmin: (s: School) => void;
  onOpenAdmin: (s: School) => void;
  onViewSite: (s: School) => void;
  onSuspend: (s: School) => void;
  onActivate: (s: School) => void;
  onDelete: (s: School) => void;
  onBackup: (s: School) => void;
  onClone: (s: School) => void;
  onRepair: (s: School) => void;
}) {
  const isBusy = (k: string) => busy === s.id + ":" + k;
  const statusColor = s.status === "active" ? "bg-emerald-500/15 text-emerald-800 border-emerald-500/40"
    : s.status === "suspended" ? "bg-red-500/15 text-red-800 border-red-500/40"
    : "bg-amber-500/15 text-amber-900 border-amber-500/40";

  return (
    <article
      className="overflow-hidden rounded-sm border border-border bg-card shadow-sm transition-shadow hover:shadow-md"
      style={{ borderTop: `4px solid ${s.primary_color}` }}
    >
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 p-5 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
        <div
          className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-sm border border-border"
          style={{ background: s.primary_color, color: s.accent_color }}
        >
          <ValidatedImage src={s.logo_url} role="logos" tenantName={s.name} primaryColor={s.primary_color} accentColor={s.accent_color} alt={s.name} className="h-full w-full object-contain" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="min-w-0 truncate font-serif text-xl text-primary">{s.name}</h2>
            <span className={`rounded-sm border px-1.5 py-0.5 text-[10px] uppercase tracking-widest ${statusColor}`}>{s.status}</span>
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            /{s.slug} · {s.subscription_tier}
            {s.city ? ` · ${s.city}${s.country ? ", " + s.country : ""}` : ""}
          </p>
          {counts && (
            <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-muted-foreground">
              <span><strong className="text-foreground">{counts.students}</strong> students</span>
              <span><strong className="text-foreground">{counts.staff}</strong> staff</span>
              <span><strong className="text-foreground">{counts.users}</strong> users</span>
            </div>
          )}
        </div>
        <div className="col-span-2 flex gap-1 sm:col-span-1 sm:justify-end">
          {[s.primary_color, s.secondary_color, s.accent_color].map((c, i) => (
            <span key={i} className="h-4 w-4 rounded-sm border border-border" style={{ background: c }} />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 border-t border-border bg-parchment/40 p-4 sm:grid-cols-2 md:grid-cols-3">
        <Btn icon={ChevronRight} label="Open School" onClick={() => onOpen(s)} loading={isBusy("open")} primary />
        <Btn icon={LogIn} label="Login as Admin" onClick={() => onLoginAdmin(s)} loading={isBusy("impersonate")} />
        <Btn icon={ExternalLink} label="View Website" onClick={() => onViewSite(s)} />
        <Btn icon={LayoutDashboard} label="Admin Dashboard" onClick={() => onOpenAdmin(s)} loading={isBusy("admin")} />
        <LinkBtn icon={Users} label="Manage Users" to={`/brandbridge/${s.id}?tab=users`} />
        <LinkBtn icon={CreditCard} label="Subscription" to={`/brandbridge/${s.id}?tab=settings`} />
        <LinkBtn icon={Globe} label="Manage Domain" to={`/brandbridge/${s.id}?tab=domains`} />
        <LinkBtn icon={Settings} label="School Settings" to={`/brandbridge/${s.id}?tab=settings`} />
        <LinkBtn icon={Palette} label="Change Branding" to={`/brandbridge/${s.id}?tab=branding`} />
        <LinkBtn icon={Layers} label="Manage Modules" to={`/brandbridge/${s.id}?tab=modules`} />
        <NavBtn icon={Database} label="Generate Demo Data" to="/admin/dev" onNav={async () => onOpenAdmin(s)} />
        <Btn icon={Wrench} label="Repair Database" onClick={() => onRepair(s)} loading={isBusy("repair")} />
        <Btn icon={Copy} label="Clone School" onClick={() => onClone(s)} loading={isBusy("clone")} />
        <Btn icon={Download} label="Backup School" onClick={() => onBackup(s)} loading={isBusy("backup")} />
        {s.status === "active" ? (
          <Btn icon={Pause} label="Suspend" onClick={() => onSuspend(s)} loading={isBusy("suspend")} danger />
        ) : (
          <Btn icon={Play} label="Activate" onClick={() => onActivate(s)} loading={isBusy("activate")} />
        )}
        <Btn icon={Trash2} label="Delete School" onClick={() => onDelete(s)} loading={isBusy("delete")} danger />
      </div>
    </article>
  );
}

function Btn({ icon: Icon, label, onClick, loading, primary, danger }: {
  icon: any; label: string; onClick: () => void; loading?: boolean; primary?: boolean; danger?: boolean;
}) {
  const base = "flex min-h-11 min-w-0 items-center gap-1.5 rounded-sm border px-2.5 py-2 text-xs font-medium transition-colors disabled:opacity-60";
  const style = primary
    ? "border-primary bg-primary text-primary-foreground hover:brightness-110"
    : danger
    ? "border-red-500/50 bg-red-500/5 text-red-800 hover:bg-red-500/10"
    : "border-border bg-card hover:border-accent";
  return (
    <button onClick={onClick} disabled={loading} className={`${base} ${style}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{loading ? "…" : label}</span>
    </button>
  );
}

function NavBtn({ icon: Icon, label, onNav }: { icon: any; label: string; to: string; onNav: () => Promise<void> }) {
  return (
    <button
      onClick={async () => { await onNav(); }}
      className="flex min-h-11 min-w-0 items-center gap-1.5 rounded-sm border border-border bg-card px-2.5 py-2 text-xs font-medium hover:border-accent"
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  );
}

function LinkBtn({ icon: Icon, label, to }: { icon: any; label: string; to: string }) {
  return (
    <Link to={to} className="flex min-h-11 min-w-0 items-center gap-1.5 rounded-sm border border-border bg-card px-2.5 py-2 text-xs font-medium hover:border-accent">
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{label}</span>
    </Link>
  );
}

// keep referenced for type safety
void schoolPublicUrl;
