import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { platformAssetUrl, platformSettingsQuery, type PlatformSlide } from "@/components/platform/PlatformLanding";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Trash2, UploadCloud, GripVertical } from "lucide-react";
import { LoadingBlock } from "@/components/ui/spinner";

export const Route = createFileRoute("/_authenticated/brandbridge/platform-settings")({
  component: PlatformSettingsPage,
});

const HEADING_FONTS = [
  "Cormorant Garamond", "Libre Baskerville", "Playfair Display", "Merriweather", "Lora",
  "EB Garamond", "DM Serif Display", "Instrument Serif", "Space Grotesk", "Syne",
  "Outfit", "Sora", "Bebas Neue", "Archivo Black",
];
const BODY_FONTS = [
  "Inter", "DM Sans", "Work Sans", "Manrope", "Nunito Sans",
  "IBM Plex Sans", "Karla", "Figtree", "Jakarta Sans", "Source Sans 3",
];

type DefaultSlide = { url: string; caption?: string | null };

type SettingsForm = {
  id?: string;
  tagline: string;
  hero_title: string;
  hero_subtitle: string;
  cta_primary_label: string;
  cta_primary_href: string;
  cta_secondary_label: string;
  cta_secondary_href: string;
  slides: PlatformSlide[];
  font_heading: string;
  font_body: string;
  primary_color: string;
  accent_color: string;
  contact_email: string;
  support_phone: string;
  whatsapp_number: string;
  office_address: string;
  business_hours: string;
  footer_text: string;
  facebook_url: string;
  instagram_url: string;
  linkedin_url: string;
  youtube_url: string;
  tiktok_url: string;
  meta_title: string;
  meta_description: string;
  default_slides: DefaultSlide[];
  logo_url: string;
  favicon_url: string;
  site_domain: string;
};

const empty: SettingsForm = {
  tagline: "", hero_title: "", hero_subtitle: "",
  cta_primary_label: "", cta_primary_href: "",
  cta_secondary_label: "", cta_secondary_href: "",
  slides: [],
  font_heading: "Cormorant Garamond", font_body: "Inter",
  primary_color: "#0B1F3A", accent_color: "#C9A227",
  contact_email: "", support_phone: "", whatsapp_number: "", office_address: "", business_hours: "", footer_text: "",
  facebook_url: "", instagram_url: "", linkedin_url: "", youtube_url: "", tiktok_url: "",
  meta_title: "", meta_description: "",
  default_slides: [],
  logo_url: "", favicon_url: "", site_domain: "",
};

function PlatformSettingsPage() {
  const qc = useQueryClient();
  const [allowed, setAllowed] = useState<null | boolean>(null);
  const [form, setForm] = useState<SettingsForm>(empty);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) { setAllowed(false); return; }
      const { data: r } = await supabase.from("user_roles").select("role").eq("user_id", u.user.id).eq("role", "super_admin").maybeSingle();
      if (!r) { setAllowed(false); return; }
      setAllowed(true);
      const { data: rows } = await supabase.rpc("get_platform_settings_admin");
      const data = (rows as any[] | null)?.[0] ?? null;
      if (data) {
        setForm({
          id: data.id,
          tagline: data.tagline ?? "",
          hero_title: data.hero_title ?? "",
          hero_subtitle: data.hero_subtitle ?? "",
          cta_primary_label: data.cta_primary_label ?? "",
          cta_primary_href: data.cta_primary_href ?? "",
          cta_secondary_label: data.cta_secondary_label ?? "",
          cta_secondary_href: data.cta_secondary_href ?? "",
          slides: (data.slides as PlatformSlide[]) ?? [],
          font_heading: (data as any).font_heading ?? "Cormorant Garamond",
          font_body: (data as any).font_body ?? "Inter",
          primary_color: (data as any).primary_color ?? "#0B1F3A",
          accent_color: (data as any).accent_color ?? "#C9A227",
          contact_email: (data as any).contact_email ?? "",
          support_phone: (data as any).support_phone ?? "",
          whatsapp_number: (data as any).whatsapp_number ?? "",
          office_address: (data as any).office_address ?? "",
          business_hours: (data as any).business_hours ?? "",
          footer_text: (data as any).footer_text ?? "",
          facebook_url: (data as any).facebook_url ?? "",
          instagram_url: (data as any).instagram_url ?? "",
          linkedin_url: (data as any).linkedin_url ?? "",
          youtube_url: (data as any).youtube_url ?? "",
          tiktok_url: (data as any).tiktok_url ?? "",
          meta_title: (data as any).meta_title ?? "",
          meta_description: (data as any).meta_description ?? "",
          default_slides: ((data as any).default_slides as DefaultSlide[]) ?? [],
          logo_url: (data as any).logo_url ?? "",
          favicon_url: (data as any).favicon_url ?? "",
          site_domain: (data as any).site_domain ?? "",
        });
      }
    })();
  }, []);

  const fontsHref = useMemo(() => {
    const families = Array.from(new Set([...HEADING_FONTS, ...BODY_FONTS, form.font_heading, form.font_body].filter(Boolean)));
    return `https://fonts.googleapis.com/css2?${families
      .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:wght@400;500;600;700`)
      .join("&")}&display=swap`;
  }, [form.font_heading, form.font_body]);

  async function save() {
    setBusy(true); setMsg(null);
    const payload: any = {
      tagline: form.tagline || null,
      hero_title: form.hero_title || null,
      hero_subtitle: form.hero_subtitle || null,
      cta_primary_label: form.cta_primary_label || null,
      cta_primary_href: form.cta_primary_href || null,
      cta_secondary_label: form.cta_secondary_label || null,
      cta_secondary_href: form.cta_secondary_href || null,
      slides: form.slides,
      font_heading: form.font_heading || null,
      font_body: form.font_body || null,
      primary_color: form.primary_color || null,
      accent_color: form.accent_color || null,
      contact_email: form.contact_email || null,
      support_phone: form.support_phone || null,
      whatsapp_number: form.whatsapp_number || null,
      office_address: form.office_address || null,
      business_hours: form.business_hours || null,
      footer_text: form.footer_text || null,
      facebook_url: form.facebook_url || null,
      instagram_url: form.instagram_url || null,
      linkedin_url: form.linkedin_url || null,
      youtube_url: form.youtube_url || null,
      tiktok_url: form.tiktok_url || null,
      meta_title: form.meta_title || null,
      meta_description: form.meta_description || null,
      default_slides: form.default_slides,
      logo_url: form.logo_url || null,
      favicon_url: form.favicon_url || null,
      site_domain: form.site_domain || null,
    };
    const q = form.id
      ? supabase.from("platform_settings").update(payload).eq("id", form.id).select("id").maybeSingle()
      : supabase.from("platform_settings").insert(payload).select("id").maybeSingle();
    const { data: saved, error } = await q;
    if (!error && saved?.id && !form.id) setForm((f) => ({ ...f, id: saved.id }));
    if (!error) await qc.invalidateQueries({ queryKey: platformSettingsQuery.queryKey });
    setBusy(false);
    setMsg(error ? error.message : "Saved.");
  }

  async function uploadFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setBusy(true); setMsg(null);
    const added: PlatformSlide[] = [];
    for (const file of Array.from(files)) {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `slides/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from("platform-assets").upload(path, file, {
        cacheControl: "3600", contentType: file.type || undefined, upsert: false,
      });
      if (error) { setMsg(error.message); setBusy(false); return; }
      added.push({ path, caption: "" });
    }
    setForm((f) => ({ ...f, slides: [...f.slides, ...added] }));
    setBusy(false);
    setMsg(`${added.length} image(s) uploaded. Click Save to publish.`);
  }

  async function removeSlide(index: number) {
    const slide = form.slides[index];
    if (slide?.path) await supabase.storage.from("platform-assets").remove([slide.path]);
    setForm((f) => ({ ...f, slides: f.slides.filter((_, i) => i !== index) }));
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= form.slides.length) return;
    const next = [...form.slides];
    [next[index], next[target]] = [next[target], next[index]];
    setForm((f) => ({ ...f, slides: next }));
  }

  function addDefaultSlide() {
    setForm((f) => ({ ...f, default_slides: [...f.default_slides, { url: "", caption: "" }] }));
  }
  function updateDefault(i: number, patch: Partial<DefaultSlide>) {
    setForm((f) => {
      const next = [...f.default_slides];
      next[i] = { ...next[i], ...patch };
      return { ...f, default_slides: next };
    });
  }
  function removeDefault(i: number) {
    setForm((f) => ({ ...f, default_slides: f.default_slides.filter((_, idx) => idx !== i) }));
  }

  async function uploadBrandAsset(kind: "logo" | "favicon", file: File | null) {
    if (!file) return;
    setBusy(true); setMsg(null);
    const ext = (file.name.split(".").pop() || "png").toLowerCase();
    const path = `brand/${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from("platform-assets").upload(path, file, {
      cacheControl: "3600", contentType: file.type || undefined, upsert: false,
    });
    if (error) { setMsg(error.message); setBusy(false); return; }
    const url = platformAssetUrl(path);
    setForm((f) => kind === "logo" ? { ...f, logo_url: url } : { ...f, favicon_url: url });
    setBusy(false);
    setMsg(`${kind === "logo" ? "Logo" : "Favicon"} uploaded. Click Save to publish.`);
  }

  if (allowed === null) return <LoadingBlock />;
  if (!allowed) return <div className="p-8"><p className="text-sm text-destructive">Super admin only.</p></div>;

  return (
    <div className="min-h-dvh bg-background">
      <link rel="stylesheet" href={fontsHref} />
      <header className="border-b border-border/60 bg-card">
        <div className="container-page grid min-h-16 gap-2 py-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
          <Link to="/brandbridge" className="inline-flex min-w-0 items-center gap-1 text-sm text-muted-foreground hover:text-primary">
            <ArrowLeft className="h-4 w-4" /> Schools management
          </Link>
          <h1 className="min-w-0 truncate font-serif text-xl text-primary sm:ml-2">Platform settings</h1>
        </div>
      </header>

      <main className="container-page max-w-4xl space-y-8 py-6 sm:py-10">
        <section className="rounded-sm border border-border bg-card p-6">
          <h2 className="font-serif text-lg text-primary">Brand identity & domain</h2>
          <p className="text-xs text-muted-foreground">Upload the logo shown in the platform header, the browser favicon, and set the platform's primary domain.</p>
          <span className="my-3 block gold-rule" />
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label className="text-xs uppercase tracking-widest text-secondary">Platform logo</label>
              <div className="mt-2 flex items-center gap-3">
                <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-sm border border-border bg-muted">
                  {form.logo_url ? <img src={form.logo_url} alt="Logo" className="h-full w-full object-contain" /> : <span className="text-xs text-muted-foreground">None</span>}
                </div>
                <div className="flex min-w-0 flex-wrap gap-2">
                  <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-sm border border-input bg-background px-3 py-2 text-xs hover:bg-muted">
                    <UploadCloud className="h-4 w-4" /> Upload
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadBrandAsset("logo", e.target.files?.[0] ?? null)} />
                  </label>
                  {form.logo_url && (
                    <button type="button" onClick={() => setForm({ ...form, logo_url: "" })} className="inline-flex min-h-10 items-center gap-1 rounded-sm border border-destructive/40 px-3 py-2 text-xs text-destructive hover:bg-destructive/10">
                      <Trash2 className="h-3 w-3" /> Remove
                    </button>
                  )}
                </div>
              </div>
              <input value={form.logo_url} onChange={(e) => setForm({ ...form, logo_url: e.target.value })} placeholder="Or paste image URL"
                className="mt-2 w-full rounded-sm border border-input bg-background px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest text-secondary">Favicon</label>
              <div className="mt-2 flex items-center gap-3">
                <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-sm border border-border bg-muted">
                  {form.favicon_url ? <img src={form.favicon_url} alt="Favicon" className="h-10 w-10 object-contain" /> : <span className="text-xs text-muted-foreground">None</span>}
                </div>
                <div className="flex min-w-0 flex-wrap gap-2">
                  <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-sm border border-input bg-background px-3 py-2 text-xs hover:bg-muted">
                    <UploadCloud className="h-4 w-4" /> Upload
                    <input type="file" accept="image/png,image/x-icon,image/svg+xml,image/jpeg,image/webp" className="hidden" onChange={(e) => uploadBrandAsset("favicon", e.target.files?.[0] ?? null)} />
                  </label>
                  {form.favicon_url && (
                    <button type="button" onClick={() => setForm({ ...form, favicon_url: "" })} className="inline-flex min-h-10 items-center gap-1 rounded-sm border border-destructive/40 px-3 py-2 text-xs text-destructive hover:bg-destructive/10">
                      <Trash2 className="h-3 w-3" /> Remove
                    </button>
                  )}
                </div>
              </div>
              <input value={form.favicon_url} onChange={(e) => setForm({ ...form, favicon_url: e.target.value })} placeholder="Or paste favicon URL"
                className="mt-2 w-full rounded-sm border border-input bg-background px-3 py-2 text-xs" />
              <p className="mt-1 text-[11px] text-muted-foreground">Square PNG/SVG recommended (32×32 or 64×64).</p>
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs uppercase tracking-widest text-secondary">Primary platform domain</label>
              <input value={form.site_domain} onChange={(e) => setForm({ ...form, site_domain: e.target.value })} placeholder="brandbridgeweb.site"
                className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" />
              <p className="mt-1 text-[11px] text-muted-foreground">Used for canonical links, sharing previews, and outbound emails. Point DNS A record @ → 185.158.133.1 and add www.</p>
            </div>
          </div>
        </section>

        <section className="rounded-sm border border-border bg-card p-6">
          <h2 className="font-serif text-lg text-primary">Landing page content</h2>
          <span className="my-3 block gold-rule" />
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Tagline" v={form.tagline} on={(v) => setForm({ ...form, tagline: v })} />
            <F label="Hero title" v={form.hero_title} on={(v) => setForm({ ...form, hero_title: v })} />
            <F label="Hero subtitle" v={form.hero_subtitle} on={(v) => setForm({ ...form, hero_subtitle: v })} multi col />
            <F label="Primary CTA label" v={form.cta_primary_label} on={(v) => setForm({ ...form, cta_primary_label: v })} />
            <F label="Primary CTA link" v={form.cta_primary_href} on={(v) => setForm({ ...form, cta_primary_href: v })} />
            <F label="Secondary CTA label" v={form.cta_secondary_label} on={(v) => setForm({ ...form, cta_secondary_label: v })} />
            <F label="Secondary CTA link" v={form.cta_secondary_href} on={(v) => setForm({ ...form, cta_secondary_href: v })} />
          </div>
        </section>

        <section className="rounded-sm border border-border bg-card p-6">
          <h2 className="font-serif text-lg text-primary">Typography</h2>
          <p className="text-xs text-muted-foreground">Fonts for the Brandbridge platform landing. Changes apply site-wide after save.</p>
          <span className="my-3 block gold-rule" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs uppercase tracking-widest text-secondary">Heading font</label>
              <select value={form.font_heading} onChange={(e) => setForm({ ...form, font_heading: e.target.value })}
                className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm">
                {HEADING_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
              <p className="mt-2 text-2xl" style={{ fontFamily: `"${form.font_heading}", serif` }}>The quick brown fox</p>
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest text-secondary">Body font</label>
              <select value={form.font_body} onChange={(e) => setForm({ ...form, font_body: e.target.value })}
                className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm">
                {BODY_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
              <p className="mt-2 text-base" style={{ fontFamily: `"${form.font_body}", sans-serif` }}>The quick brown fox jumps over the lazy dog.</p>
            </div>
          </div>
        </section>

        <section className="rounded-sm border border-border bg-card p-6">
          <h2 className="font-serif text-lg text-primary">Brand colors</h2>
          <span className="my-3 block gold-rule" />
          <div className="grid gap-4 sm:grid-cols-2">
            <ColorF label="Primary color" v={form.primary_color} on={(v) => setForm({ ...form, primary_color: v })} />
            <ColorF label="Accent color" v={form.accent_color} on={(v) => setForm({ ...form, accent_color: v })} />
          </div>
        </section>

        <section className="rounded-sm border border-border bg-card p-6">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="min-w-0">
              <h2 className="font-serif text-lg text-primary">Slideshow images</h2>
              <p className="text-xs text-muted-foreground">Uploaded photos appear as a rotating background behind the platform hero.</p>
            </div>
            <label className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-sm border border-input bg-background px-4 py-2 text-sm hover:bg-muted sm:justify-self-end">
              <UploadCloud className="h-4 w-4" /> Upload images
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => uploadFiles(e.target.files)} />
            </label>
          </div>
          <span className="my-3 block gold-rule" />
          {form.slides.length === 0 ? (
            <p className="text-sm text-muted-foreground">No uploaded slides yet. Default slides below will show instead.</p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {form.slides.map((s, i) => (
                <li key={s.path} className="group relative overflow-hidden rounded-sm border border-border bg-background">
                  <div className="aspect-video overflow-hidden bg-muted">
                    <img src={platformAssetUrl(s.path)} alt={s.caption ?? ""} className="h-full w-full object-cover" />
                  </div>
                  <div className="space-y-2 p-3">
                    <input value={s.caption ?? ""} placeholder="Caption (optional)"
                      onChange={(e) => {
                        const next = [...form.slides];
                        next[i] = { ...next[i], caption: e.target.value };
                        setForm({ ...form, slides: next });
                      }}
                      className="w-full rounded-sm border border-input bg-background px-2 py-1 text-xs" />
                    <div className="grid gap-2 text-xs sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                      <div className="flex gap-1">
                        <button type="button" onClick={() => move(i, -1)} className="rounded-sm border border-input px-2 py-1 hover:bg-muted">↑</button>
                        <button type="button" onClick={() => move(i, 1)} className="rounded-sm border border-input px-2 py-1 hover:bg-muted">↓</button>
                        <span className="ml-2 inline-flex items-center gap-1 text-muted-foreground"><GripVertical className="h-3 w-3" />#{i + 1}</span>
                      </div>
                      <button type="button" onClick={() => removeSlide(i)} className="inline-flex min-h-9 items-center justify-center gap-1 rounded-sm border border-destructive/40 px-2 py-1 text-destructive hover:bg-destructive/10 sm:justify-self-end">
                        <Trash2 className="h-3 w-3" /> Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-sm border border-border bg-card p-6">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="min-w-0">
              <h2 className="font-serif text-lg text-primary">Default slideshow (URLs)</h2>
              <p className="text-xs text-muted-foreground">Shown when no uploaded slides exist. Great for demo tenants and initial launches.</p>
            </div>
            <button type="button" onClick={addDefaultSlide} className="min-h-11 rounded-sm border border-input bg-background px-3 py-2 text-xs hover:bg-muted sm:justify-self-end">
              + Add URL
            </button>
          </div>
          <span className="my-3 block gold-rule" />
          {form.default_slides.length === 0 ? (
            <p className="text-sm text-muted-foreground">No default slides. Add image URLs to show a default hero background.</p>
          ) : (
            <ul className="space-y-3">
              {form.default_slides.map((s, i) => (
                <li key={i} className="grid gap-2 rounded-sm border border-border bg-background p-3 sm:grid-cols-[96px_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-center">
                  <div className="aspect-video overflow-hidden rounded-sm bg-muted">
                    {s.url ? <img src={s.url} alt={s.caption ?? ""} className="h-full w-full object-cover" /> : null}
                  </div>
                  <input value={s.url} placeholder="https://…/image.jpg" onChange={(e) => updateDefault(i, { url: e.target.value })}
                    className="w-full min-w-0 rounded-sm border border-input bg-background px-3 py-2 text-sm" />
                  <input value={s.caption ?? ""} placeholder="Caption (optional)" onChange={(e) => updateDefault(i, { caption: e.target.value })}
                    className="w-full min-w-0 rounded-sm border border-input bg-background px-3 py-2 text-sm" />
                  <button type="button" onClick={() => removeDefault(i)} className="inline-flex shrink-0 items-center justify-center gap-1 rounded-sm border border-destructive/40 px-2 py-1 text-xs text-destructive hover:bg-destructive/10">
                    <Trash2 className="h-3 w-3" /> Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-sm border border-border bg-card p-6">
          <h2 className="font-serif text-lg text-primary">Contact & footer</h2>
          <span className="my-3 block gold-rule" />
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Contact email" v={form.contact_email} on={(v) => setForm({ ...form, contact_email: v })} />
            <F label="Support phone" v={form.support_phone} on={(v) => setForm({ ...form, support_phone: v })} />
            <F label="WhatsApp number" v={form.whatsapp_number} on={(v) => setForm({ ...form, whatsapp_number: v })} />
            <F label="Office address" v={form.office_address} on={(v) => setForm({ ...form, office_address: v })} />
            <F label="Business hours" v={form.business_hours} on={(v) => setForm({ ...form, business_hours: v })} />
            <F label="Footer text" v={form.footer_text} on={(v) => setForm({ ...form, footer_text: v })} col />
          </div>
        </section>

        <section className="rounded-sm border border-border bg-card p-6">
          <h2 className="font-serif text-lg text-primary">Social links</h2>
          <span className="my-3 block gold-rule" />
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Facebook URL" v={form.facebook_url} on={(v) => setForm({ ...form, facebook_url: v })} />
            <F label="Instagram URL" v={form.instagram_url} on={(v) => setForm({ ...form, instagram_url: v })} />
            <F label="LinkedIn URL" v={form.linkedin_url} on={(v) => setForm({ ...form, linkedin_url: v })} />
            <F label="YouTube URL" v={form.youtube_url} on={(v) => setForm({ ...form, youtube_url: v })} />
            <F label="TikTok URL" v={form.tiktok_url} on={(v) => setForm({ ...form, tiktok_url: v })} />
          </div>
        </section>

        <section className="rounded-sm border border-border bg-card p-6">
          <h2 className="font-serif text-lg text-primary">SEO</h2>
          <span className="my-3 block gold-rule" />
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Meta title" v={form.meta_title} on={(v) => setForm({ ...form, meta_title: v })} col />
            <F label="Meta description" v={form.meta_description} on={(v) => setForm({ ...form, meta_description: v })} col multi />
          </div>
        </section>

        <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
          <button onClick={save} disabled={busy} className="min-h-11 rounded-sm bg-primary px-5 py-2.5 text-sm text-primary-foreground disabled:opacity-60">
            {busy ? "Saving…" : "Save settings"}
          </button>
          {msg && <p className="min-w-0 text-sm text-primary">{msg}</p>}
        </div>
      </main>
    </div>
  );
}

function F({ label, v, on, col, multi }: { label: string; v: string; on: (v: string) => void; col?: boolean; multi?: boolean }) {
  return (
    <div className={col ? "sm:col-span-2" : ""}>
      <label className="text-xs uppercase tracking-widest text-secondary">{label}</label>
      {multi
        ? <textarea rows={3} value={v} onChange={(e) => on(e.target.value)} className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        : <input value={v} onChange={(e) => on(e.target.value)} className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" />
      }
    </div>
  );
}

function ColorF({ label, v, on }: { label: string; v: string; on: (v: string) => void }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-secondary">{label}</label>
      <div className="mt-1 flex items-center gap-2">
        <input type="color" value={/^#[0-9a-fA-F]{6}$/.test(v) ? v : "#000000"} onChange={(e) => on(e.target.value)}
          className="h-10 w-14 cursor-pointer rounded-sm border border-input bg-background" />
        <input value={v} onChange={(e) => on(e.target.value)} placeholder="#0B1F3A"
          className="w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" />
      </div>
    </div>
  );
}
