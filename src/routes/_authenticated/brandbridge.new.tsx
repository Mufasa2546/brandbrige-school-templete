import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { provisionSchool, checkSubdomain } from "@/lib/school-provision.functions";
import { supabase } from "@/integrations/supabase/client";
import { LoadingBlock } from "@/components/ui/spinner";

export const Route = createFileRoute("/_authenticated/brandbridge/new")({
  head: () => ({ meta: [{ title: "New School — Brandbridge" }, { name: "robots", content: "noindex" }] }),
  component: WizardPage,
});

type Modules = Record<string, boolean>;

const ALL_MODULES: { key: string; label: string; group: string }[] = [
  { key: "admissions", label: "Admissions", group: "Academic" },
  { key: "attendance", label: "Attendance", group: "Academic" },
  { key: "homework", label: "Homework", group: "Academic" },
  { key: "assignments", label: "Assignments", group: "Academic" },
  { key: "results", label: "Results & Marks", group: "Academic" },
  { key: "online_learning", label: "Online Learning", group: "Academic" },
  { key: "library", label: "Library", group: "Operations" },
  { key: "transport", label: "Transport", group: "Operations" },
  { key: "hostel", label: "Hostel", group: "Operations" },
  { key: "medical", label: "Medical / Clinic", group: "Operations" },
  { key: "finance", label: "Finance & Fees", group: "Operations" },
  { key: "news", label: "News", group: "Website" },
  { key: "events", label: "Events", group: "Website" },
  { key: "gallery", label: "Gallery", group: "Website" },
  { key: "downloads", label: "Downloads", group: "Website" },
  { key: "alumni", label: "Alumni", group: "Community" },
  { key: "donations", label: "Donations", group: "Community" },
  { key: "messaging", label: "In-app Messaging", group: "Communications" },
  { key: "email", label: "Email Notifications", group: "Communications" },
  { key: "sms", label: "SMS Notifications", group: "Communications" },
  { key: "ai_assistant", label: "AI Assistant", group: "Advanced" },
];

const TIER_PRESETS: Record<string, Modules> = {
  bronze: Object.fromEntries(ALL_MODULES.map((m) => [m.key, ["news", "events", "gallery", "downloads", "admissions", "email"].includes(m.key)])),
  silver: Object.fromEntries(ALL_MODULES.map((m) => [m.key, !["ai_assistant", "sms", "donations", "hostel"].includes(m.key)])),
  gold: Object.fromEntries(ALL_MODULES.map((m) => [m.key, true])),
  enterprise: Object.fromEntries(ALL_MODULES.map((m) => [m.key, true])),
};

const STEPS = ["General", "Contact", "Branding", "Domain", "Academic", "Administrator", "Subscription", "Modules"];

function slugify(v: string) {
  return v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function genPassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghjkmnpqrstuvwxyz";
  const digit = "23456789";
  const special = "!@#$%^&*";
  const all = upper + lower + digit + special;
  // Guarantee at least one of each category
  const req = [
    upper[Math.floor(Math.random() * upper.length)],
    lower[Math.floor(Math.random() * lower.length)],
    digit[Math.floor(Math.random() * digit.length)],
    special[Math.floor(Math.random() * special.length)],
  ];
  const rest = Array.from({ length: 10 }, () => all[Math.floor(Math.random() * all.length)]);
  return [...req, ...rest].sort(() => Math.random() - 0.5).join("");
}

function passwordChecks(pw: string) {
  return {
    length: pw.length >= 8,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    digit: /[0-9]/.test(pw),
    special: /[^A-Za-z0-9]/.test(pw),
  };
}
function passwordScore(pw: string) {
  return Object.values(passwordChecks(pw)).filter(Boolean).length;
}

const PROVISION_STAGES = [
  "Checking school information",
  "Creating tenant",
  "Creating database records",
  "Creating authentication",
  "Creating administrator",
  "Applying branding",
  "Publishing website",
  "Preparing portals",
  "Configuring permissions",
  "Provisioning storage",
  "Loading default settings",
  "Seeding CMS",
  "Building homepage",
  "Importing defaults",
  "Finalising",
];


function WizardPage() {
  const navigate = useNavigate();
  const [ok, setOk] = useState<null | boolean>(null);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [stageIdx, setStageIdx] = useState(0);


  const [f, setF] = useState<any>({
    name: "", short_name: "", slug: "", school_type: "secondary", ownership: "private",
    motto: "", mission: "", vision: "", year_founded: null, registration_number: "",
    phone: "", whatsapp: "", email: "", website: "", address: "", city: "", province: "", country: "Zimbabwe",
    gps_lat: null, gps_lng: null, maps_url: "",
    logo_url: "", favicon_url: "", login_bg_url: "", hero_image_url: "",
    primary_color: "#0b2340", secondary_color: "#8b0e2f", accent_color: "#c8a24b",
    font_heading: "Cormorant Garamond", font_body: "Inter", dark_mode_enabled: false,
    subdomain: "", custom_domain: "",
    curriculum: "zimsec", terms_per_year: 3, academic_year_name: String(new Date().getFullYear()),
    grades_offered: ["Form 1", "Form 2", "Form 3", "Form 4"], streams: ["A", "B"], subjects: [], departments: [],
    admin_full_name: "", admin_email: "", admin_phone: "", admin_password: genPassword(),
    subscription_tier: "silver", modules_enabled: TIER_PRESETS.silver,
  });

  const set = (k: string, v: any) => setF((prev: any) => ({ ...prev, [k]: v }));

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return setOk(false);
      const { data: r } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id).eq("role", "super_admin").maybeSingle();
      setOk(!!r);
    })();
  }, []);

  useEffect(() => {
    if (f.name && !f.slug) set("slug", slugify(f.name));
    if (f.name && !f.subdomain) set("subdomain", slugify(f.name));
    if (f.name && !f.short_name) set("short_name", f.name.split(" ")[0]);
  }, [f.name]);

  const provision = useServerFn(provisionSchool);
  const check = useServerFn(checkSubdomain);
  const [avail, setAvail] = useState<{ subdomain_available?: boolean; slug_available?: boolean; domain_available?: boolean }>({});

  useEffect(() => {
    if (step !== 3 || !f.subdomain) return;
    const t = setTimeout(async () => {
      try {
        const r = await check({ data: { subdomain: f.subdomain, slug: f.slug, domain: f.custom_domain || undefined } });
        setAvail(r);
      } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [f.subdomain, f.slug, f.custom_domain, step]);

  function next() { setErr(null); setStep((s) => Math.min(s + 1, STEPS.length - 1)); }
  function prev() { setErr(null); setStep((s) => Math.max(s - 1, 0)); }

  function validateBeforeSubmit(): string | null {
    if (!f.name?.trim()) return "School name is required.";
    if (!/^[a-z0-9-]+$/.test(f.slug || "")) return "URL slug may only contain lowercase letters, numbers and hyphens.";
    if (!/^[a-z0-9-]+$/.test(f.subdomain || "")) return "Subdomain may only contain lowercase letters, numbers and hyphens.";
    if (!f.admin_full_name?.trim()) return "Administrator full name is required.";
    if (!f.admin_email?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.admin_email)) return "Administrator email is not a valid email address.";
    const pc = passwordChecks(f.admin_password || "");
    if (!pc.length) return "Administrator password must be at least 8 characters.";
    if (!pc.upper) return "Administrator password must include an uppercase letter.";
    if (!pc.lower) return "Administrator password must include a lowercase letter.";
    if (!pc.digit) return "Administrator password must include a number.";
    if (!pc.special) return "Administrator password must include a special character.";
    return null;
  }

  async function submit() {
    const localErr = validateBeforeSubmit();
    if (localErr) {
      setErr(localErr);
      // Jump to the step containing the field
      if (localErr.startsWith("Administrator")) setStep(5);
      else if (localErr.startsWith("Subdomain") || localErr.startsWith("URL slug")) setStep(3);
      else setStep(0);
      return;
    }
    setBusy(true); setErr(null); setStageIdx(0);
    // Simulated staged progress runs alongside the server call so the user
    // always sees forward motion instead of a blank spinner.
    let cancelled = false;
    const tick = () => {
      if (cancelled) return;
      setStageIdx((i) => Math.min(i + 1, PROVISION_STAGES.length - 2));
    };
    const interval = setInterval(tick, 700);
    try {
      const payload = {
        ...f,
        year_founded: f.year_founded ? Number(f.year_founded) : null,
        gps_lat: f.gps_lat ? Number(f.gps_lat) : null,
        gps_lng: f.gps_lng ? Number(f.gps_lng) : null,
        custom_domain: f.custom_domain || null,
      };
      const r = await provision({ data: payload });
      cancelled = true;
      clearInterval(interval);
      setStageIdx(PROVISION_STAGES.length - 1);
      setResult(r);
    } catch (e: any) {
      cancelled = true;
      clearInterval(interval);
      setErr(e?.message ?? "We couldn't create the school. Please try again.");
    } finally {
      setBusy(false);
    }
  }


  if (ok === null) return <LoadingBlock />;
  if (!ok) return (
    <div className="p-10">
      <h1 className="font-serif text-3xl text-primary">Restricted</h1>
      <p className="mt-2 text-muted-foreground">Super admin access required.</p>
      <Link to="/admin" className="mt-4 inline-block text-secondary">← Back to admin</Link>
    </div>
  );

  if (result) return (
    <div className="">
      <div className="mx-auto max-w-2xl rounded-sm border border-border bg-card p-8">
        <p className="text-xs uppercase tracking-[0.3em] text-accent">Success</p>
        <h1 className="mt-2 font-serif text-3xl text-primary">{f.name} is live</h1>
        <span className="my-4 block gold-rule" />
        <p className="text-sm text-muted-foreground">A complete school website, admin dashboard, portals, and default records have been provisioned.</p>
        <div className="mt-6 space-y-3 text-sm">
          <Row k="Preview URL" v={result.preview_url} />
          <Row k="Subdomain" v={`https://${result.subdomain}.brandbridgeweb.site`} copy />
          <Row k="Live URL" v={`https://${result.subdomain}.brandbridgeweb.site`} />
          <Row k="Slug" v={result.slug} />
          <Row k="Admin email" v={result.admin_email} />
          <Row k="Temp password" v={result.admin_password} copy />
        </div>
        <p className="mt-4 rounded-sm bg-amber-50 p-3 text-xs text-amber-900">Save the temporary password now — it will not be shown again. Share it with the administrator so they can sign in and change it.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button onClick={() => navigate({ to: "/brandbridge" })} className="min-h-11 rounded-sm border border-border px-4 py-2 text-sm">Back to HQ</button>
          <a href={result.preview_url} className="inline-flex min-h-11 items-center justify-center rounded-sm bg-primary px-4 py-2 text-center text-sm text-primary-foreground" target="_blank" rel="noreferrer">Open school website ↗</a>
        </div>
      </div>
    </div>
  );

  return (
    <div className="">
      <header className="border-b border-border bg-primary p-5 text-primary-foreground md:p-8">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.3em] text-accent">Brandbridge</p>
            <h1 className="mt-1 truncate font-serif text-3xl">Onboard a school</h1>
          </div>
          <Link to="/brandbridge" className="inline-flex min-h-11 items-center justify-center rounded-sm border border-accent/50 bg-primary/30 px-3 py-2 text-sm text-primary-foreground/80 hover:bg-primary/50 hover:text-accent">← Cancel</Link>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          {STEPS.map((s, i) => (
            <button key={s} onClick={() => i < step && setStep(i)} className={`rounded-full px-3 py-1 text-xs uppercase tracking-widest ${i === step ? "bg-accent text-primary" : i < step ? "bg-primary-foreground/20" : "bg-primary-foreground/10 opacity-60"}`}>{i + 1}. {s}</button>
          ))}
        </div>
      </header>

      <div className="mx-auto max-w-3xl p-4 sm:p-6 md:p-8">
        <div className="rounded-sm border border-border bg-card p-6">
          {step === 0 && <StepGeneral f={f} set={set} />}
          {step === 1 && <StepContact f={f} set={set} />}
          {step === 2 && <StepBranding f={f} set={set} />}
          {step === 3 && <StepDomain f={f} set={set} avail={avail} />}
          {step === 4 && <StepAcademic f={f} set={set} />}
          {step === 5 && <StepAdmin f={f} set={set} />}
          {step === 6 && <StepSubscription f={f} set={set} />}
          {step === 7 && <StepModules f={f} set={set} />}

          {err && (
            <div className="mt-4 rounded-sm border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">We couldn't create the school</p>
                  <p className="mt-1">{err}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(err)}
                  className="shrink-0 rounded-sm border border-destructive/40 px-2 py-1 text-[11px] uppercase tracking-widest hover:bg-destructive/10"
                >
                  Copy details
                </button>
              </div>
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button onClick={prev} disabled={step === 0 || busy} className="min-h-11 rounded-sm border border-border px-4 py-2 text-sm disabled:opacity-40">← Back</button>
            {step < STEPS.length - 1 ? (
              <button onClick={next} className="min-h-11 rounded-sm bg-primary px-4 py-2 text-sm text-primary-foreground">Next →</button>
            ) : (
              <button onClick={submit} disabled={busy} className="min-h-11 rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-primary disabled:opacity-50">{busy ? "Creating school…" : "Create school"}</button>
            )}
          </div>
        </div>
      </div>

      {busy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-primary/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-sm border border-accent/40 bg-card p-6 shadow-xl">
            <p className="text-xs uppercase tracking-[0.3em] text-accent">Provisioning</p>
            <h3 className="mt-1 font-serif text-2xl text-primary">Setting up {f.name || "your school"}</h3>
            <span className="my-3 block gold-rule" />
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-accent transition-all duration-500"
                style={{ width: `${Math.round(((stageIdx + 1) / PROVISION_STAGES.length) * 100)}%` }}
              />
            </div>
            <p className="mt-2 text-right text-xs text-muted-foreground">
              {Math.round(((stageIdx + 1) / PROVISION_STAGES.length) * 100)}%
            </p>
            <ul className="mt-4 max-h-64 space-y-1 overflow-y-auto text-sm">
              {PROVISION_STAGES.map((s, i) => (
                <li
                  key={s}
                  className={`flex items-center gap-2 ${
                    i < stageIdx ? "text-emerald-700" : i === stageIdx ? "text-primary font-medium" : "text-muted-foreground"
                  }`}
                >
                  <span className="w-4 shrink-0">{i < stageIdx ? "✓" : i === stageIdx ? "•" : "◦"}</span>
                  <span>{s}…</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}


function Row({ k, v, copy }: { k: string; v: string; copy?: boolean }) {
  return (
    <div className="grid gap-1 border-b border-border/60 pb-2 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:gap-3">
      <span className="text-xs uppercase tracking-widest text-muted-foreground">{k}</span>
      <span className="min-w-0 break-all font-mono text-sm sm:text-right">{v}</span>
      {copy && <button onClick={() => navigator.clipboard.writeText(v)} className="min-h-9 rounded-sm px-2 text-xs text-secondary hover:bg-muted">copy</button>}
    </div>
  );
}

function Field({ label, children, hint }: any) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-secondary">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
function TxT({ v, on, ...p }: any) { return <input value={v ?? ""} onChange={(e) => on(e.target.value)} {...p} className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" />; }
function TA({ v, on }: any) { return <textarea value={v ?? ""} onChange={(e) => on(e.target.value)} rows={3} className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" />; }
function Sel({ v, on, options }: any) {
  return <select value={v} onChange={(e) => on(e.target.value)} className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm">{options.map((o: any) => <option key={o.v} value={o.v}>{o.l}</option>)}</select>;
}

function StepGeneral({ f, set }: any) {
  return (
    <div className="grid gap-4">
      <h2 className="font-serif text-2xl text-primary">General information</h2>
      <div className="grid grid-cols-2 gap-4">
        <Field label="School name"><TxT v={f.name} on={(v: string) => set("name", v)} required /></Field>
        <Field label="Short name"><TxT v={f.short_name} on={(v: string) => set("short_name", v)} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="School type">
          <Sel v={f.school_type} on={(v: string) => set("school_type", v)} options={[
            { v: "primary", l: "Primary" }, { v: "secondary", l: "Secondary" }, { v: "combined", l: "Combined" }, { v: "college", l: "College" }, { v: "university", l: "University" }, { v: "training", l: "Training Institute" },
          ]} />
        </Field>
        <Field label="Ownership">
          <Sel v={f.ownership} on={(v: string) => set("ownership", v)} options={[
            { v: "government", l: "Government" }, { v: "private", l: "Private" }, { v: "trust", l: "Trust" }, { v: "mission", l: "Mission" }, { v: "other", l: "Other" },
          ]} />
        </Field>
      </div>
      <Field label="Motto"><TxT v={f.motto} on={(v: string) => set("motto", v)} /></Field>
      <Field label="Mission"><TA v={f.mission} on={(v: string) => set("mission", v)} /></Field>
      <Field label="Vision"><TA v={f.vision} on={(v: string) => set("vision", v)} /></Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Year founded"><TxT v={f.year_founded} on={(v: string) => set("year_founded", v)} type="number" /></Field>
        <Field label="Registration number"><TxT v={f.registration_number} on={(v: string) => set("registration_number", v)} /></Field>
      </div>
    </div>
  );
}

function StepContact({ f, set }: any) {
  return (
    <div className="grid gap-4">
      <h2 className="font-serif text-2xl text-primary">Contact details</h2>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Phone"><TxT v={f.phone} on={(v: string) => set("phone", v)} /></Field>
        <Field label="WhatsApp"><TxT v={f.whatsapp} on={(v: string) => set("whatsapp", v)} /></Field>
        <Field label="Email"><TxT v={f.email} on={(v: string) => set("email", v)} type="email" /></Field>
        <Field label="Website"><TxT v={f.website} on={(v: string) => set("website", v)} /></Field>
      </div>
      <Field label="Physical address"><TA v={f.address} on={(v: string) => set("address", v)} /></Field>
      <div className="grid grid-cols-3 gap-4">
        <Field label="City"><TxT v={f.city} on={(v: string) => set("city", v)} /></Field>
        <Field label="Province"><TxT v={f.province} on={(v: string) => set("province", v)} /></Field>
        <Field label="Country"><TxT v={f.country} on={(v: string) => set("country", v)} /></Field>
      </div>
      <div className="grid grid-cols-3 gap-4">
        <Field label="GPS Latitude"><TxT v={f.gps_lat} on={(v: string) => set("gps_lat", v)} type="number" step="any" /></Field>
        <Field label="GPS Longitude"><TxT v={f.gps_lng} on={(v: string) => set("gps_lng", v)} type="number" step="any" /></Field>
        <Field label="Google Maps URL"><TxT v={f.maps_url} on={(v: string) => set("maps_url", v)} /></Field>
      </div>
    </div>
  );
}

function LogoField({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  const [err, setErr] = useState<string | null>(null);
  function pick(file: File | null) {
    setErr(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) { setErr("Please choose an image file."); return; }
    if (file.size > 1024 * 1024) { setErr("Image must be under 1 MB. Compress it first."); return; }
    const reader = new FileReader();
    reader.onload = () => onChange(String(reader.result || ""));
    reader.onerror = () => setErr("Could not read that file.");
    reader.readAsDataURL(file);
  }
  return (
    <Field label={label} hint={hint}>
      <div className="mt-1 flex items-start gap-3">
        <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-sm border border-input bg-background">
          {value ? <img src={value} alt="" className="h-full w-full object-contain" /> : <span className="text-[10px] uppercase tracking-widest text-muted-foreground">No file</span>}
        </div>
        <div className="flex-1 space-y-2">
          <input type="text" value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder="Paste image URL…" className="w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" />
          <div className="flex items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-input bg-background px-3 py-1.5 text-xs font-medium hover:border-accent">
              <input type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
              Upload file
            </label>
            {value && <button type="button" onClick={() => onChange("")} className="text-xs text-muted-foreground hover:text-destructive">Clear</button>}
          </div>
          {err && <p className="text-xs text-destructive">{err}</p>}
        </div>
      </div>
    </Field>
  );
}

function StepBranding({ f, set }: any) {
  return (
    <div className="grid gap-4">
      <h2 className="font-serif text-2xl text-primary">Branding</h2>
      <p className="text-xs text-muted-foreground">Upload the school's logo and brand assets, or paste hosted URLs. PNG or SVG with a transparent background looks best. Keep files under 1 MB.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <LogoField label="Logo" value={f.logo_url} onChange={(v) => set("logo_url", v)} hint="Shown top-left on the school website." />
        <LogoField label="Favicon" value={f.favicon_url} onChange={(v) => set("favicon_url", v)} hint="Small square icon (browser tab)." />
        <LogoField label="Login background" value={f.login_bg_url} onChange={(v) => set("login_bg_url", v)} />
        <LogoField label="Homepage hero image" value={f.hero_image_url} onChange={(v) => set("hero_image_url", v)} />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Field label="Primary"><input type="color" value={f.primary_color} onChange={(e) => set("primary_color", e.target.value)} className="mt-1 h-10 w-full rounded-sm border border-input" /></Field>
        <Field label="Secondary"><input type="color" value={f.secondary_color} onChange={(e) => set("secondary_color", e.target.value)} className="mt-1 h-10 w-full rounded-sm border border-input" /></Field>
        <Field label="Accent"><input type="color" value={f.accent_color} onChange={(e) => set("accent_color", e.target.value)} className="mt-1 h-10 w-full rounded-sm border border-input" /></Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Heading font"><TxT v={f.font_heading} on={(v: string) => set("font_heading", v)} /></Field>
        <Field label="Body font"><TxT v={f.font_body} on={(v: string) => set("font_body", v)} /></Field>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.dark_mode_enabled} onChange={(e) => set("dark_mode_enabled", e.target.checked)} /> Enable dark mode option for this school</label>

      <div className="mt-3 rounded-sm border border-border p-4">
        <p className="text-xs uppercase tracking-widest text-secondary">Live preview</p>
        <div className="mt-2 flex items-center gap-4">
          <div className="h-14 w-14 rounded-sm" style={{ background: f.primary_color }} />
          <div className="h-14 w-14 rounded-sm" style={{ background: f.secondary_color }} />
          <div className="h-14 w-14 rounded-sm" style={{ background: f.accent_color }} />
          <p className="text-2xl" style={{ fontFamily: `"${f.font_heading}", serif`, color: f.primary_color }}>{f.name || "Your school"}</p>
        </div>
      </div>
    </div>
  );
}

function StepDomain({ f, set, avail }: any) {
  return (
    <div className="grid gap-4">
      <h2 className="font-serif text-2xl text-primary">Domain</h2>
      <Field label="URL slug (used in preview links)">
        <TxT v={f.slug} on={(v: string) => set("slug", slugify(v))} />
        {f.slug && <p className={`mt-1 text-xs ${avail.slug_available === false ? "text-destructive" : "text-muted-foreground"}`}>{avail.slug_available === false ? "Slug already taken" : "Available"}</p>}
      </Field>
      <Field label="Brandbridge subdomain">
        <div className="mt-1 flex items-center rounded-sm border border-input bg-background text-sm">
          <input value={f.subdomain} onChange={(e) => set("subdomain", slugify(e.target.value))} className="flex-1 bg-transparent px-3 py-2 outline-none" />
          <span className="border-l border-input px-3 text-muted-foreground">.brandbridgeweb.site</span>
        </div>
        {f.subdomain && <p className={`mt-1 text-xs ${avail.subdomain_available === false ? "text-destructive" : "text-muted-foreground"}`}>{avail.subdomain_available === false ? "Subdomain already taken" : "Available"}</p>}
      </Field>
      <Field label="Custom domain (optional)" hint="e.g. www.yourschool.ac.zw — you'll add DNS records after provisioning.">
        <TxT v={f.custom_domain} on={(v: string) => set("custom_domain", v.trim().toLowerCase())} placeholder="www.example.ac.zw" />
        {f.custom_domain && <p className={`mt-1 text-xs ${avail.domain_available === false ? "text-destructive" : "text-muted-foreground"}`}>{avail.domain_available === false ? "Domain already registered to another school" : "Available"}</p>}
      </Field>
    </div>
  );
}

function ChipInput({ label, list, set }: { label: string; list: string[]; set: (v: string[]) => void }) {
  const [txt, setTxt] = useState("");
  return (
    <Field label={label}>
      <div className="mt-1 flex flex-wrap gap-2 rounded-sm border border-input bg-background p-2">
        {list.map((v) => (
          <span key={v} className="flex items-center gap-1 rounded-sm bg-secondary/10 px-2 py-1 text-xs text-secondary">
            {v}<button onClick={() => set(list.filter((x) => x !== v))} className="text-secondary/60">×</button>
          </span>
        ))}
        <input value={txt} onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => {
          if (e.key === "Enter" && txt.trim()) { e.preventDefault(); if (!list.includes(txt.trim())) set([...list, txt.trim()]); setTxt(""); }
        }} placeholder="Type and press Enter" className="min-w-[120px] flex-1 bg-transparent px-2 py-1 text-sm outline-none" />
      </div>
    </Field>
  );
}

function StepAcademic({ f, set }: any) {
  return (
    <div className="grid gap-4">
      <h2 className="font-serif text-2xl text-primary">Academic structure</h2>
      <div className="grid grid-cols-3 gap-4">
        <Field label="Academic year"><TxT v={f.academic_year_name} on={(v: string) => set("academic_year_name", v)} /></Field>
        <Field label="Terms per year"><TxT v={f.terms_per_year} on={(v: string) => set("terms_per_year", Number(v) || 3)} type="number" min="1" max="4" /></Field>
        <Field label="Curriculum">
          <Sel v={f.curriculum} on={(v: string) => set("curriculum", v)} options={[
            { v: "zimsec", l: "ZIMSEC" }, { v: "cambridge", l: "Cambridge" }, { v: "ib", l: "IB" }, { v: "other", l: "Other" },
          ]} />
        </Field>
      </div>
      <ChipInput label="Grades offered" list={f.grades_offered} set={(v) => set("grades_offered", v)} />
      <ChipInput label="Streams" list={f.streams} set={(v) => set("streams", v)} />
      <ChipInput label="Departments (leave empty for defaults)" list={f.departments} set={(v) => set("departments", v)} />
      <ChipInput label="Subjects (leave empty for curriculum defaults)" list={f.subjects} set={(v) => set("subjects", v)} />
    </div>
  );
}

function StepAdmin({ f, set }: any) {
  const [showPw, setShowPw] = useState(false);
  const pw = f.admin_password || "";
  const checks = passwordChecks(pw);
  const score = passwordScore(pw);
  const strengthLabel = ["Too short", "Weak", "Fair", "Good", "Strong", "Excellent"][score] ?? "";
  const strengthColor = ["bg-destructive", "bg-destructive", "bg-amber-500", "bg-amber-500", "bg-emerald-500", "bg-emerald-600"][score] ?? "bg-muted";
  return (
    <div className="grid gap-4">
      <h2 className="font-serif text-2xl text-primary">First administrator</h2>
      <p className="text-xs text-muted-foreground">This person becomes the School Administrator and can create teachers, staff and students.</p>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Full name"><TxT v={f.admin_full_name} on={(v: string) => set("admin_full_name", v)} /></Field>
        <Field label="Phone"><TxT v={f.admin_phone} on={(v: string) => set("admin_phone", v)} /></Field>
        <Field label="Email"><TxT v={f.admin_email} on={(v: string) => set("admin_email", v)} type="email" /></Field>
        <div />
      </div>
      <Field label="Temporary password">
        <div className="mt-1 flex gap-2">
          <input
            type={showPw ? "text" : "password"}
            value={pw}
            onChange={(e) => set("admin_password", e.target.value)}
            className="flex-1 rounded-sm border border-input bg-background px-3 py-2 font-mono text-sm"
          />
          <button type="button" onClick={() => setShowPw((s) => !s)} className="rounded-sm border border-border px-3 text-xs" aria-label={showPw ? "Hide password" : "Show password"}>
            {showPw ? "Hide" : "Show"}
          </button>
          <button type="button" onClick={() => set("admin_password", genPassword())} className="rounded-sm border border-border px-3 text-xs">
            Generate secure
          </button>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div className={`h-full transition-all ${strengthColor}`} style={{ width: `${(score / 5) * 100}%` }} />
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Strength: <span className="font-medium">{strengthLabel}</span>
        </p>
        <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
          {[
            ["length", "At least 8 characters"],
            ["upper", "One uppercase letter"],
            ["lower", "One lowercase letter"],
            ["digit", "One number"],
            ["special", "One special character"],
          ].map(([k, l]) => {
            const ok = (checks as any)[k];
            return (
              <li key={k} className={ok ? "text-emerald-700" : "text-muted-foreground"}>
                {ok ? "✓" : "○"} {l}
              </li>
            );
          })}
        </ul>
      </Field>
    </div>
  );
}


function StepSubscription({ f, set }: any) {
  const tiers = [
    { v: "bronze", l: "Starter", price: "$49/mo", desc: "Public website + basic CMS" },
    { v: "silver", l: "Professional", price: "$149/mo", desc: "All portals + core modules" },
    { v: "gold", l: "Enterprise", price: "$349/mo", desc: "Everything + custom domain + all modules" },
  ];
  return (
    <div className="grid gap-4">
      <h2 className="font-serif text-2xl text-primary">Subscription plan</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {tiers.map((t) => (
          <button key={t.v} type="button" onClick={() => { set("subscription_tier", t.v); set("modules_enabled", TIER_PRESETS[t.v]); }}
            className={`rounded-sm border p-5 text-left transition ${f.subscription_tier === t.v ? "border-accent bg-accent/10 ring-2 ring-accent" : "border-border hover:border-accent/50"}`}>
            <p className="text-xs uppercase tracking-widest text-secondary">{t.l}</p>
            <p className="mt-2 font-serif text-2xl text-primary">{t.price}</p>
            <p className="mt-2 text-xs text-muted-foreground">{t.desc}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

function StepModules({ f, set }: any) {
  const groups = useMemo(() => {
    const g: Record<string, typeof ALL_MODULES> = {};
    for (const m of ALL_MODULES) (g[m.group] = g[m.group] || []).push(m);
    return g;
  }, []);
  return (
    <div className="grid gap-4">
      <h2 className="font-serif text-2xl text-primary">System modules</h2>
      <p className="text-xs text-muted-foreground">Enable or disable modules for this school. Disabled modules are hidden from portal menus.</p>
      {Object.entries(groups).map(([group, list]) => (
        <div key={group}>
          <p className="text-xs uppercase tracking-widest text-secondary">{group}</p>
          <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-3">
            {list.map((m) => (
              <label key={m.key} className="flex items-center gap-2 rounded-sm border border-border bg-background px-3 py-2 text-sm">
                <input type="checkbox" checked={!!f.modules_enabled[m.key]} onChange={(e) => set("modules_enabled", { ...f.modules_enabled, [m.key]: e.target.checked })} />
                {m.label}
              </label>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
