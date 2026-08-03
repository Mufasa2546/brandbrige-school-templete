import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { verifyDomainFn, repairSchoolFn, checkSslFn } from "@/lib/domain-mgmt.functions";
import { ArrowLeft, Save, Upload, Plus, Trash2, Check, X, RefreshCw, Copy, Globe, Palette, Settings as SettingsIcon, Layers, Users as UsersIcon, ShieldAlert, Wrench } from "lucide-react";
import { LoadingBlock } from "@/components/ui/spinner";

export const Route = createFileRoute("/_authenticated/brandbridge/$id")({
  component: SchoolDetail,
});

type Tab = "settings" | "branding" | "modules" | "domains" | "users" | "danger";

const ALL_MODULES = [
  "admissions", "attendance", "homework", "assignments", "results", "library", "transport",
  "hostel", "finance", "medical", "events", "news", "gallery", "downloads", "messaging",
  "sms", "email", "alumni", "donations", "online_learning", "ai_assistant",
] as const;

const CURRENCIES = ["USD", "ZWL", "ZAR", "GBP", "EUR", "BWP", "ZMW", "KES", "NGN"];
const TIMEZONES = ["Africa/Harare", "Africa/Johannesburg", "Africa/Nairobi", "Africa/Lagos", "Africa/Cairo", "Europe/London", "UTC"];
const LANGUAGES = [
  { code: "en", label: "English" }, { code: "sn", label: "Shona" }, { code: "nd", label: "Ndebele" },
  { code: "fr", label: "French" }, { code: "pt", label: "Portuguese" },
];

function SchoolDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("settings");
  const [school, setSchool] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase.from("schools").select("*").eq("id", id).maybeSingle();
    if (error || !data) { setNotice(error?.message ?? "School not found"); setLoading(false); return; }
    setSchool(data);
    setLoading(false);
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  if (loading) return <LoadingBlock />;
  if (!school) return <div className="p-10">School not found. <Link to="/brandbridge" className="text-secondary">Back</Link></div>;

  return (
    <div className="">
      <header className="border-b border-border bg-primary p-5 text-primary-foreground md:p-8">
        <button onClick={() => navigate({ to: "/brandbridge" })} className="mb-4 inline-flex min-h-11 items-center gap-1.5 rounded-sm border border-accent/50 bg-primary/30 px-3 py-2 text-xs uppercase tracking-widest text-accent hover:bg-primary/50 hover:text-accent/80">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to schools
        </button>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.3em] text-accent">Manage School</p>
            <h1 className="mt-1 truncate font-serif text-3xl md:text-4xl">{school.name}</h1>
            <p className="mt-1 truncate text-sm text-primary-foreground/70">/{school.slug} · {school.status}</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-none lg:grid-flow-col lg:auto-cols-max">
            <a href={`/?school=${school.slug}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 min-w-0 items-center justify-center rounded-sm border border-accent/60 bg-primary/40 px-3 py-2 text-center text-xs uppercase tracking-widest text-accent hover:bg-primary/60">View site</a>
            <a href={`/admin?school=${school.slug}`} className="inline-flex min-h-11 min-w-0 items-center justify-center rounded-sm bg-accent px-3 py-2 text-center text-xs font-semibold uppercase tracking-widest text-primary">Open admin</a>
          </div>
        </div>
      </header>

      <nav className="flex flex-wrap gap-1 border-b border-border bg-card/60 px-4 md:px-8">
        {([
          ["settings", SettingsIcon, "Settings"],
          ["branding", Palette, "Branding"],
          ["modules", Layers, "Modules"],
          ["domains", Globe, "Domains"],
          ["users", UsersIcon, "Users"],
          ["danger", ShieldAlert, "Danger Zone"],
        ] as const).map(([k, Icon, label]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`flex items-center gap-1.5 border-b-2 px-4 py-3 text-sm ${tab === k ? "border-accent text-primary" : "border-transparent text-muted-foreground hover:text-primary"}`}>
            <Icon className="h-4 w-4" />{label}
          </button>
        ))}
      </nav>

      {notice && <div className="mx-6 mt-4 rounded-sm border border-accent/50 bg-accent/10 px-3 py-2 text-sm text-primary md:mx-8">{notice}</div>}

      <div className="p-6 md:p-8">
        {tab === "settings" && <SettingsTab school={school} onSaved={(msg) => { setNotice(msg); load(); }} />}
        {tab === "branding" && <BrandingTab school={school} onSaved={(msg) => { setNotice(msg); load(); }} />}
        {tab === "modules" && <ModulesTab school={school} onSaved={(msg) => { setNotice(msg); load(); }} />}
        {tab === "domains" && <DomainsTab school={school} onNotice={setNotice} />}
        {tab === "users" && <UsersTab school={school} onNotice={setNotice} />}
        {tab === "danger" && <DangerTab school={school} onNotice={setNotice} onChanged={load} />}
      </div>
    </div>
  );
}

/* ---------------- SETTINGS ---------------- */
function SettingsTab({ school, onSaved }: { school: any; onSaved: (msg: string) => void }) {
  const [f, setF] = useState<any>(school);
  const [saving, setSaving] = useState(false);
  useEffect(() => setF(school), [school.id]);

  async function save() {
    setSaving(true);
    const patch = {
      name: f.name, short_name: f.short_name, motto: f.motto, mission: f.mission, vision: f.vision, history: f.history,
      address: f.address, phone: f.phone, whatsapp: f.whatsapp, email: f.email, website: f.website,
      principal_name: f.principal_name, principal_message: f.principal_message, headmaster_name: f.headmaster_name,
      currency: f.currency, timezone: f.timezone, language: f.language, admission_status: f.admission_status,
      academic_calendar_url: f.academic_calendar_url,
      facebook_url: f.facebook_url, instagram_url: f.instagram_url, linkedin_url: f.linkedin_url, youtube_url: f.youtube_url, tiktok_url: f.tiktok_url,
      opening_hours: f.opening_hours, city: f.city, country: f.country, province: f.province,
    };
    const { error } = await supabase.from("schools").update(patch).eq("id", school.id);
    setSaving(false);
    onSaved(error ? `Error: ${error.message}` : "Settings saved.");
  }

  return (
    <div className="max-w-4xl">
      <Section title="Identity">
        <Field label="School name" v={f.name} on={(v)=>setF({...f, name:v})} />
        <Field label="Short name" v={f.short_name ?? ""} on={(v)=>setF({...f, short_name:v})} />
        <Field label="Motto" v={f.motto ?? ""} on={(v)=>setF({...f, motto:v})} col />
        <Field label="Mission" v={f.mission ?? ""} on={(v)=>setF({...f, mission:v})} col multi />
        <Field label="Vision" v={f.vision ?? ""} on={(v)=>setF({...f, vision:v})} col multi />
        <Field label="History" v={f.history ?? ""} on={(v)=>setF({...f, history:v})} col multi />
      </Section>

      <Section title="Leadership">
        <Field label="Principal" v={f.principal_name ?? ""} on={(v)=>setF({...f, principal_name:v})} />
        <Field label="Headmaster / Head Teacher" v={f.headmaster_name ?? ""} on={(v)=>setF({...f, headmaster_name:v})} />
        <Field label="Principal message" v={f.principal_message ?? ""} on={(v)=>setF({...f, principal_message:v})} col multi />
      </Section>

      <Section title="Contact">
        <Field label="Address" v={f.address ?? ""} on={(v)=>setF({...f, address:v})} col />
        <Field label="Phone" v={f.phone ?? ""} on={(v)=>setF({...f, phone:v})} />
        <Field label="WhatsApp" v={f.whatsapp ?? ""} on={(v)=>setF({...f, whatsapp:v})} />
        <Field label="Email" v={f.email ?? ""} on={(v)=>setF({...f, email:v})} />
        <Field label="Website" v={f.website ?? ""} on={(v)=>setF({...f, website:v})} />
        <Field label="City" v={f.city ?? ""} on={(v)=>setF({...f, city:v})} />
        <Field label="Province" v={f.province ?? ""} on={(v)=>setF({...f, province:v})} />
        <Field label="Country" v={f.country ?? ""} on={(v)=>setF({...f, country:v})} />
        <Field label="Opening hours" v={f.opening_hours ?? ""} on={(v)=>setF({...f, opening_hours:v})} col />
      </Section>

      <Section title="Regional & Admissions">
        <Select label="Currency" v={f.currency ?? "USD"} on={(v)=>setF({...f, currency:v})} opts={CURRENCIES} />
        <Select label="Timezone" v={f.timezone ?? "Africa/Harare"} on={(v)=>setF({...f, timezone:v})} opts={TIMEZONES} />
        <Select label="Language" v={f.language ?? "en"} on={(v)=>setF({...f, language:v})} opts={LANGUAGES.map(l => l.code)} labels={LANGUAGES.map(l => l.label)} />
        <Select label="Admission status" v={f.admission_status ?? "open"} on={(v)=>setF({...f, admission_status:v})} opts={["open", "closed", "waitlist"]} />
        <Field label="Academic calendar URL" v={f.academic_calendar_url ?? ""} on={(v)=>setF({...f, academic_calendar_url:v})} col />
      </Section>

      <Section title="Social">
        <Field label="Facebook" v={f.facebook_url ?? ""} on={(v)=>setF({...f, facebook_url:v})} />
        <Field label="Instagram" v={f.instagram_url ?? ""} on={(v)=>setF({...f, instagram_url:v})} />
        <Field label="LinkedIn" v={f.linkedin_url ?? ""} on={(v)=>setF({...f, linkedin_url:v})} />
        <Field label="YouTube" v={f.youtube_url ?? ""} on={(v)=>setF({...f, youtube_url:v})} />
        <Field label="TikTok" v={f.tiktok_url ?? ""} on={(v)=>setF({...f, tiktok_url:v})} />
      </Section>

      <button onClick={save} disabled={saving} className="mt-2 inline-flex items-center gap-1.5 rounded-sm bg-primary px-5 py-2.5 text-sm text-primary-foreground disabled:opacity-60">
        <Save className="h-4 w-4" />{saving ? "Saving…" : "Save settings"}
      </button>
    </div>
  );
}

/* ---------------- BRANDING ---------------- */
function BrandingTab({ school, onSaved }: { school: any; onSaved: (msg: string) => void }) {
  const [f, setF] = useState<any>(school);
  const [saving, setSaving] = useState(false);
  useEffect(() => setF(school), [school.id]);

  async function uploadTo(field: string, file: File) {
    const ext = file.name.split(".").pop() ?? "png";
    const path = `${school.slug}/branding/${field}-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("school-assets").upload(path, file, { upsert: true, contentType: file.type });
    if (upErr) { onSaved(`Upload failed: ${upErr.message}`); return; }
    const { data: signed } = await supabase.storage.from("school-assets").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
    const url = signed?.signedUrl;
    if (url) setF({ ...f, [field]: url });
  }

  async function save() {
    setSaving(true);
    const patch = {
      logo_url: f.logo_url, favicon_url: f.favicon_url, header_logo_url: f.header_logo_url,
      portal_logo_url: f.portal_logo_url, email_logo_url: f.email_logo_url, login_bg_url: f.login_bg_url,
      primary_color: f.primary_color, secondary_color: f.secondary_color, accent_color: f.accent_color,
      font_heading: f.font_heading, font_body: f.font_body, logo_size: f.logo_size, logo_display_mode: f.logo_display_mode,
    };
    const { error } = await supabase.from("schools").update(patch).eq("id", school.id);
    setSaving(false);
    onSaved(error ? `Error: ${error.message}` : "Branding saved. Refresh public site to see changes.");
  }

  const Uploader = ({ field, label }: { field: string; label: string }) => (
    <div className="rounded-sm border border-border bg-card p-3">
      <label className="text-xs uppercase tracking-widest text-secondary">{label}</label>
      <div className="mt-2 flex items-center gap-3">
        <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-sm border border-border bg-parchment/50">
          {f[field] ? <img src={f[field]} alt="" className="h-full w-full object-contain" /> : <span className="text-[10px] text-muted-foreground">none</span>}
        </div>
        <div className="flex-1 space-y-1.5">
          <input type="url" placeholder="Paste URL…" value={f[field] ?? ""} onChange={(e)=>setF({...f, [field]: e.target.value})}
            className="w-full rounded-sm border border-input bg-background px-2 py-1.5 text-xs" />
          <label className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-input bg-background px-2 py-1 text-xs hover:border-accent">
            <Upload className="h-3 w-3" /> Upload
            <input type="file" accept="image/*" className="hidden" onChange={(e)=>e.target.files?.[0] && uploadTo(field, e.target.files[0])} />
          </label>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-5xl">
      <Section title="Logos & Images">
        <div className="col-span-full grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Uploader field="logo_url" label="Primary logo" />
          <Uploader field="header_logo_url" label="Header logo" />
          <Uploader field="portal_logo_url" label="Portal logo" />
          <Uploader field="email_logo_url" label="Email logo" />
          <Uploader field="favicon_url" label="Favicon" />
          <Uploader field="login_bg_url" label="Login background" />
        </div>
      </Section>

      <Section title="Colours">
        <ColorField label="Primary" v={f.primary_color} on={(v)=>setF({...f, primary_color:v})} />
        <ColorField label="Secondary" v={f.secondary_color} on={(v)=>setF({...f, secondary_color:v})} />
        <ColorField label="Accent" v={f.accent_color} on={(v)=>setF({...f, accent_color:v})} />
      </Section>

      <Section title="Typography">
        <Field label="Heading font" v={f.font_heading ?? ""} on={(v)=>setF({...f, font_heading:v})} />
        <Field label="Body font" v={f.font_body ?? ""} on={(v)=>setF({...f, font_body:v})} />
      </Section>

      <button onClick={save} disabled={saving} className="mt-2 inline-flex items-center gap-1.5 rounded-sm bg-primary px-5 py-2.5 text-sm text-primary-foreground disabled:opacity-60">
        <Save className="h-4 w-4" />{saving ? "Saving…" : "Save branding"}
      </button>
    </div>
  );
}

/* ---------------- MODULES ---------------- */
function ModulesTab({ school, onSaved }: { school: any; onSaved: (msg: string) => void }) {
  const [mods, setMods] = useState<Record<string, boolean>>(school.modules_enabled ?? {});
  const [saving, setSaving] = useState(false);
  async function save() {
    setSaving(true);
    const { error } = await supabase.from("schools").update({ modules_enabled: mods }).eq("id", school.id);
    setSaving(false);
    onSaved(error ? `Error: ${error.message}` : "Module settings saved.");
  }
  return (
    <div className="max-w-4xl">
      <p className="mb-4 text-sm text-muted-foreground">Enable or disable modules for <strong>{school.name}</strong>. Disabled modules are hidden from portals and admin nav.</p>
      <div className="grid gap-2 rounded-sm border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3">
        {ALL_MODULES.map((m) => (
          <label key={m} className="flex cursor-pointer items-center justify-between rounded-sm border border-border bg-background px-3 py-2 hover:border-accent">
            <span className="text-sm capitalize">{m.replace(/_/g, " ")}</span>
            <input type="checkbox" checked={!!mods[m]} onChange={(e)=>setMods({ ...mods, [m]: e.target.checked })} />
          </label>
        ))}
      </div>
      <button onClick={save} disabled={saving} className="mt-4 inline-flex items-center gap-1.5 rounded-sm bg-primary px-5 py-2.5 text-sm text-primary-foreground disabled:opacity-60">
        <Save className="h-4 w-4" />{saving ? "Saving…" : "Save modules"}
      </button>
    </div>
  );
}

/* ---------------- DOMAINS ---------------- */
type Domain = {
  id: string; domain: string; is_primary: boolean; kind: string;
  verified: boolean; verified_at: string | null; ssl_status: string;
  ssl_checked_at: string | null; ssl_last_error: string | null;
  force_https: boolean; redirect_to_primary: boolean; dns_txt_token: string;
};
function DomainsTab({ school, onNotice }: { school: any; onNotice: (m: string) => void }) {
  const [list, setList] = useState<Domain[]>([]);
  const [newDomain, setNewDomain] = useState("");
  const [newKind, setNewKind] = useState<"primary" | "alias" | "subdomain">("alias");
  const [busy, setBusy] = useState<string | null>(null);
  const [polling, setPolling] = useState<Record<string, boolean>>({});
  const verifyFn = useServerFn(verifyDomainFn);
  const sslFn = useServerFn(checkSslFn);

  async function load() {
    const { data } = await supabase.from("school_domains").select("*").eq("school_id", school.id).order("is_primary", { ascending: false });
    setList((data as Domain[]) ?? []);
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [school.id]);

  // Auto-poll SSL status every 30s for any verified domain that isn't Active/Failed yet.
  useEffect(() => {
    const targets = list.filter((d) => d.verified && d.ssl_status !== "active" && d.ssl_status !== "failed");
    if (targets.length === 0) return;
    let cancelled = false;
    async function tick() {
      for (const d of targets) {
        if (cancelled) return;
        setPolling((p) => ({ ...p, [d.id]: true }));
        try { await sslFn({ data: { domain_id: d.id } }); } catch { /* transient */ }
        setPolling((p) => ({ ...p, [d.id]: false }));
      }
      if (!cancelled) await load();
    }
    // First run soon, then every 30s.
    const first = setTimeout(tick, 1500);
    const iv = setInterval(tick, 30000);
    return () => { cancelled = true; clearTimeout(first); clearInterval(iv); };
    // eslint-disable-next-line
  }, [list.map((d) => `${d.id}:${d.ssl_status}:${d.verified}`).join(",")]);

  async function addDomain() {
    if (!newDomain.trim()) return;
    const cleaned = newDomain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    setBusy("add");
    const isPrimary = newKind === "primary" && list.length === 0;
    const { error } = await supabase.from("school_domains").insert({
      school_id: school.id, domain: cleaned, kind: newKind, is_primary: isPrimary,
    });
    setBusy(null);
    if (error) { onNotice(error.message); return; }
    setNewDomain("");
    onNotice(`Added ${cleaned}. Add the DNS records shown below then click Verify.`);
    load();
  }

  async function removeDomain(d: Domain) {
    if (!confirm(`Remove ${d.domain}?`)) return;
    await supabase.from("school_domains").delete().eq("id", d.id);
    onNotice(`Removed ${d.domain}.`);
    load();
  }

  async function setPrimary(d: Domain) {
    await supabase.from("school_domains").update({ is_primary: false }).eq("school_id", school.id);
    await supabase.from("school_domains").update({ is_primary: true, kind: "primary" }).eq("id", d.id);
    onNotice(`${d.domain} is now the primary domain.`);
    load();
  }

  async function verify(d: Domain) {
    setBusy(`verify:${d.id}`);
    try {
      const res = await verifyFn({ data: { domain_id: d.id } });
      if (res.verified) onNotice(`✓ ${d.domain} verified.`);
      else onNotice(`Verification pending for ${d.domain}. TXT ${res.expected_host} should contain "${res.expected_token}".`);
    } catch (e: any) {
      onNotice(`Verify failed: ${e?.message ?? e}`);
    } finally { setBusy(null); load(); }
  }

  async function checkSsl(d: Domain) {
    if (!d.verified) { onNotice(`Verify DNS ownership for ${d.domain} before checking SSL.`); return; }
    setBusy(`ssl:${d.id}`);
    try {
      const res = await sslFn({ data: { domain_id: d.id } });
      const label = res.ssl_status === "active" ? "✓ SSL Active" : res.ssl_status === "issued" ? "SSL issued — one more probe to confirm" : res.ssl_status === "failed" ? "SSL failed" : "SSL still provisioning";
      onNotice(`${d.domain}: ${label}${res.error ? ` (${res.error})` : ""}.`);
    } catch (e: any) {
      onNotice(`SSL check failed: ${e?.message ?? e}`);
    } finally { setBusy(null); load(); }
  }

  async function toggleHttps(d: Domain, next: boolean) {
    await supabase.from("school_domains").update({ force_https: next }).eq("id", d.id);
    load();
  }
  async function toggleRedirect(d: Domain, next: boolean) {
    await supabase.from("school_domains").update({ redirect_to_primary: next }).eq("id", d.id);
    load();
  }

  const fallbackSub = `${school.subdomain ?? school.slug}.brandbridgeweb.site`;

  return (
    <div className="max-w-5xl space-y-6">
      <div className="rounded-sm border border-border bg-card p-4">
        <p className="text-xs uppercase tracking-widest text-secondary">Brandbridge subdomain (automatic)</p>
        <div className="mt-2 flex items-center justify-between gap-3">
          <code className="rounded-sm bg-parchment/50 px-2 py-1 text-sm">{fallbackSub}</code>
          <button onClick={() => { navigator.clipboard.writeText(fallbackSub); onNotice("Copied."); }} className="inline-flex items-center gap-1 rounded-sm border border-input px-2 py-1 text-xs">
            <Copy className="h-3 w-3" /> Copy
          </button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Always available. Use it while custom-domain DNS propagates.</p>
      </div>

      <div className="rounded-sm border border-border bg-card p-4">
        <h3 className="font-serif text-lg text-primary">Add domain</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
          <input value={newDomain} onChange={(e)=>setNewDomain(e.target.value)} placeholder="www.schoolname.ac.zw"
            className="min-w-0 rounded-sm border border-input bg-background px-3 py-2 text-sm" />
          <select value={newKind} onChange={(e)=>setNewKind(e.target.value as any)} className="min-h-11 rounded-sm border border-input bg-background px-3 py-2 text-sm">
            <option value="primary">Primary</option>
            <option value="alias">Alias</option>
            <option value="subdomain">Subdomain</option>
          </select>
          <button onClick={addDomain} disabled={busy === "add"} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-sm bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-60">
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Supports .ac.zw · .co.zw · .sch.zw · .edu · .com · .org · .net and any custom TLD.</p>
      </div>

      <div className="space-y-3">
        {list.length === 0 && <p className="text-sm text-muted-foreground">No custom domains yet.</p>}
        {list.map((d) => (
          <div key={d.id} className="rounded-sm border border-border bg-card p-4">
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
              <div className="min-w-0">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <code className="max-w-full break-all rounded-sm bg-parchment/60 px-2 py-0.5 text-sm">{d.domain}</code>
                  {d.is_primary && <span className="rounded-sm border border-accent/50 bg-accent/10 px-1.5 py-0.5 text-[10px] uppercase tracking-widest text-primary">Primary</span>}
                  <span className="rounded-sm border border-border bg-background px-1.5 py-0.5 text-[10px] uppercase tracking-widest text-muted-foreground">{d.kind}</span>
                  {d.verified
                    ? <span className="inline-flex items-center gap-1 rounded-sm border border-emerald-500/50 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] uppercase tracking-widest text-emerald-800"><Check className="h-3 w-3" /> Verified</span>
                    : <span className="inline-flex items-center gap-1 rounded-sm border border-amber-500/50 bg-amber-500/10 px-1.5 py-0.5 text-[10px] uppercase tracking-widest text-amber-900"><X className="h-3 w-3" /> Pending</span>}
                  <SslBadge status={d.ssl_status} polling={!!polling[d.id]} />
                </div>
                {d.ssl_last_error && d.ssl_status !== "active" && (
                  <p className="mt-1 text-[11px] text-red-800/80">TLS probe: {d.ssl_last_error}</p>
                )}
                {d.ssl_checked_at && (
                  <p className="mt-0.5 text-[11px] text-muted-foreground">Last SSL check: {new Date(d.ssl_checked_at).toLocaleTimeString()}</p>
                )}
              </div>
              <div className="grid gap-2 sm:grid-flow-col sm:auto-cols-max lg:justify-end">
                <button onClick={()=>verify(d)} disabled={busy === `verify:${d.id}`} className="inline-flex min-h-10 items-center justify-center gap-1 rounded-sm border border-input bg-background px-2.5 py-1.5 text-xs hover:border-accent disabled:opacity-60">
                  <RefreshCw className={`h-3.5 w-3.5 ${busy === `verify:${d.id}` ? "animate-spin" : ""}`} /> Verify DNS
                </button>
                <button onClick={()=>checkSsl(d)} disabled={!d.verified || busy === `ssl:${d.id}`} className="inline-flex min-h-10 items-center justify-center gap-1 rounded-sm border border-input bg-background px-2.5 py-1.5 text-xs hover:border-accent disabled:opacity-40" title={d.verified ? "Probe TLS handshake" : "Verify DNS first"}>
                  <RefreshCw className={`h-3.5 w-3.5 ${busy === `ssl:${d.id}` || polling[d.id] ? "animate-spin" : ""}`} /> Check SSL
                </button>
                {!d.is_primary && <button onClick={()=>setPrimary(d)} className="min-h-10 rounded-sm border border-input bg-background px-2.5 py-1.5 text-xs hover:border-accent">Set primary</button>}
                <button onClick={()=>removeDomain(d)} className="inline-flex min-h-10 items-center justify-center gap-1 rounded-sm border border-red-500/50 bg-red-500/5 px-2.5 py-1.5 text-xs text-red-800 hover:bg-red-500/10">
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
            </div>

            <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={d.force_https} onChange={(e)=>toggleHttps(d, e.target.checked)} />
                Force HTTPS
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={d.redirect_to_primary} onChange={(e)=>toggleRedirect(d, e.target.checked)} />
                Redirect to primary domain
              </label>
            </div>

            {!d.verified && (
              <div className="mt-3 rounded-sm border border-dashed border-border bg-parchment/40 p-3">
                <p className="text-xs font-semibold uppercase tracking-widest text-secondary">DNS records to add</p>
                <table className="mt-2 w-full text-xs">
                  <thead className="text-muted-foreground">
                    <tr><th className="text-left">Type</th><th className="text-left">Name</th><th className="text-left">Value</th></tr>
                  </thead>
                  <tbody className="font-mono">
                    <tr className="border-t border-border/50"><td className="py-1">A</td><td>@</td><td>185.158.133.1</td></tr>
                    <tr className="border-t border-border/50"><td className="py-1">A</td><td>www</td><td>185.158.133.1</td></tr>
                    <tr className="border-t border-border/50"><td className="py-1">TXT</td><td>_brandbridge</td><td className="break-all">{d.dns_txt_token}</td></tr>
                  </tbody>
                </table>
                <p className="mt-2 text-[11px] text-muted-foreground">Add these at your registrar. TXT verification usually completes in minutes; SSL is issued automatically after verification.</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- USERS ---------------- */
function UsersTab({ school, onNotice }: { school: any; onNotice: (m: string) => void }) {
  const [rows, setRows] = useState<Array<{ id: string; user_id: string; role: string; full_name: string | null }>>([]);
  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("user_roles")
        .select("id, user_id, role, profiles:profiles!inner(full_name)")
        .eq("school_id", school.id);
      const list = (data ?? []).map((r: any) => ({ id: r.id, user_id: r.user_id, role: r.role, full_name: r.profiles?.full_name ?? null }));
      setRows(list);
    })();
  }, [school.id]);

  async function remove(id: string) {
    if (!confirm("Remove this role assignment?")) return;
    await supabase.from("user_roles").delete().eq("id", id);
    onNotice("Role removed.");
    setRows(rows.filter((r) => r.id !== id));
  }

  return (
    <div className="max-w-5xl">
      <p className="mb-4 text-sm text-muted-foreground">
        Users linked to this school ({rows.length}). For full user creation, class assignments and password resets, use the school's{" "}
        <a href={`/admin/staff?school=${school.slug}`} className="text-secondary underline">admin dashboard</a>.
      </p>
      <div className="overflow-hidden rounded-sm border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-parchment/40 text-xs uppercase tracking-widest text-muted-foreground">
            <tr><th className="p-2 text-left">Name</th><th className="p-2 text-left">Role</th><th className="p-2 text-left">User ID</th><th className="p-2"></th></tr>
          </thead>
          <tbody>
            {rows.length === 0 ? <tr><td colSpan={4} className="p-4 text-center text-muted-foreground">No users linked yet.</td></tr>
              : rows.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="p-2">{r.full_name ?? "—"}</td>
                  <td className="p-2"><code className="rounded-sm bg-parchment/50 px-1.5 py-0.5 text-xs">{r.role}</code></td>
                  <td className="p-2 font-mono text-[11px] text-muted-foreground">{r.user_id.slice(0, 8)}…</td>
                  <td className="p-2 text-right"><button onClick={()=>remove(r.id)} className="text-xs text-red-700 hover:underline">Remove role</button></td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------- DANGER ---------------- */
function DangerTab({ school, onNotice, onChanged }: { school: any; onNotice: (m: string) => void; onChanged: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const repairFn = useServerFn(repairSchoolFn);

  async function setStatus(status: "active" | "suspended") {
    if (!confirm(`${status === "suspended" ? "Suspend" : "Reactivate"} ${school.name}?`)) return;
    setBusy(status);
    const { error } = await supabase.from("schools").update({ status }).eq("id", school.id);
    setBusy(null);
    if (error) return onNotice(error.message);
    onNotice(`${school.name} ${status === "suspended" ? "suspended" : "reactivated"}.`);
    onChanged();
  }

  async function softDelete() {
    const typed = prompt(`Type the slug (${school.slug}) to confirm soft-delete (30-day restore window):`);
    if (typed !== school.slug) return onNotice("Cancelled.");
    setBusy("delete");
    const { error } = await supabase.from("schools").update({ deleted_at: new Date().toISOString(), status: "suspended" }).eq("id", school.id);
    setBusy(null);
    if (error) return onNotice(error.message);
    onNotice("School soft-deleted. Restore within 30 days from the schools list.");
    onChanged();
  }

  async function restore() {
    setBusy("restore");
    const { error } = await supabase.from("schools").update({ deleted_at: null, status: "active" }).eq("id", school.id);
    setBusy(null);
    if (error) return onNotice(error.message);
    onNotice("School restored.");
    onChanged();
  }

  async function repair() {
    setBusy("repair");
    try {
      const res = await repairFn({ data: { school_id: school.id } });
      onNotice(res.fixes.length ? `Repaired: ${res.fixes.join("; ")}` : "No issues detected.");
    } catch (e: any) { onNotice(`Repair failed: ${e?.message ?? e}`); }
    finally { setBusy(null); }
  }

  return (
    <div className="max-w-3xl space-y-4">
      <div className="rounded-sm border border-border bg-card p-4">
        <h3 className="font-serif text-lg text-primary">Database repair</h3>
        <p className="mt-1 text-sm text-muted-foreground">Detects orphan records and reconnects academic year, class teachers and defaults.</p>
        <button onClick={repair} disabled={busy === "repair"} className="mt-3 inline-flex items-center gap-1.5 rounded-sm border border-input bg-background px-4 py-2 text-sm hover:border-accent disabled:opacity-60">
          <Wrench className="h-4 w-4" /> {busy === "repair" ? "Running…" : "Run repair"}
        </button>
      </div>

      <div className="rounded-sm border border-amber-500/40 bg-amber-500/5 p-4">
        <h3 className="font-serif text-lg text-primary">Suspension</h3>
        <p className="mt-1 text-sm text-muted-foreground">Suspending disables portal & admin login and shows a maintenance notice on the public site. All data is retained.</p>
        <div className="mt-3 flex gap-2">
          {school.status !== "suspended"
            ? <button onClick={()=>setStatus("suspended")} disabled={busy === "suspended"} className="rounded-sm border border-amber-500/60 bg-amber-500/10 px-4 py-2 text-sm text-amber-900 hover:bg-amber-500/20 disabled:opacity-60">Suspend school</button>
            : <button onClick={()=>setStatus("active")} disabled={busy === "active"} className="rounded-sm bg-emerald-600 px-4 py-2 text-sm text-white hover:bg-emerald-700 disabled:opacity-60">Reactivate school</button>}
        </div>
      </div>

      <div className="rounded-sm border border-red-500/40 bg-red-500/5 p-4">
        <h3 className="font-serif text-lg text-red-800">Delete school</h3>
        <p className="mt-1 text-sm text-muted-foreground">Soft delete keeps all data for 30 days. After 30 days the record is permanently removed by the retention job.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {!school.deleted_at
            ? <button onClick={softDelete} disabled={busy === "delete"} className="inline-flex items-center gap-1.5 rounded-sm border border-red-500/60 bg-red-500/10 px-4 py-2 text-sm text-red-800 hover:bg-red-500/20 disabled:opacity-60"><Trash2 className="h-4 w-4" /> Soft-delete</button>
            : (
              <>
                <span className="text-sm text-red-800">Deleted at {new Date(school.deleted_at).toLocaleString()}</span>
                <button onClick={restore} disabled={busy === "restore"} className="rounded-sm bg-emerald-600 px-4 py-2 text-sm text-white hover:bg-emerald-700 disabled:opacity-60">Restore</button>
              </>
            )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- primitives ---------------- */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6 rounded-sm border border-border bg-card p-4">
      <h3 className="mb-3 font-serif text-lg text-primary">{title}</h3>
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
    </div>
  );
}
function Field({ label, v, on, col, multi }: { label: string; v: string; on: (v: string) => void; col?: boolean; multi?: boolean }) {
  return (
    <div className={col ? "sm:col-span-2" : ""}>
      <label className="text-xs uppercase tracking-widest text-secondary">{label}</label>
      {multi
        ? <textarea rows={3} value={v} onChange={(e)=>on(e.target.value)} className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        : <input value={v} onChange={(e)=>on(e.target.value)} className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" />}
    </div>
  );
}
function Select({ label, v, on, opts, labels }: { label: string; v: string; on: (v: string) => void; opts: string[]; labels?: string[] }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-secondary">{label}</label>
      <select value={v} onChange={(e)=>on(e.target.value)} className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm">
        {opts.map((o, i) => <option key={o} value={o}>{labels?.[i] ?? o}</option>)}
      </select>
    </div>
  );
}
function ColorField({ label, v, on }: { label: string; v: string; on: (v: string) => void }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-secondary">{label}</label>
      <div className="mt-1 flex items-center gap-2">
        <input type="color" value={v || "#000000"} onChange={(e)=>on(e.target.value)} className="h-9 w-14 rounded-sm border border-input bg-background" />
        <input value={v} onChange={(e)=>on(e.target.value)} className="flex-1 rounded-sm border border-input bg-background px-3 py-2 text-sm font-mono" />
      </div>
    </div>
  );
}

function SslBadge({ status, polling }: { status: string; polling: boolean }) {
  const map: Record<string, { label: string; cls: string }> = {
    active:       { label: "SSL Active",       cls: "border-emerald-500/50 bg-emerald-500/10 text-emerald-800" },
    issued:       { label: "SSL Issued",       cls: "border-emerald-500/40 bg-emerald-500/5 text-emerald-800" },
    provisioning: { label: "SSL Provisioning", cls: "border-amber-500/50 bg-amber-500/10 text-amber-900" },
    pending:      { label: "SSL Pending",      cls: "border-amber-500/50 bg-amber-500/10 text-amber-900" },
    failed:       { label: "SSL Failed",       cls: "border-red-500/50 bg-red-500/10 text-red-800" },
  };
  const m = map[status] ?? { label: `SSL ${status}`, cls: "border-border bg-background text-muted-foreground" };
  return (
    <span className={`inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-[10px] uppercase tracking-widest ${m.cls}`}>
      {polling && status !== "active" && status !== "failed" && <RefreshCw className="h-2.5 w-2.5 animate-spin" />}
      {m.label}
    </span>
  );
}
