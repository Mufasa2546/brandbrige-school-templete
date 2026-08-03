import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ChangeEvent, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";
import { buildThemeCss } from "@/lib/tenant";
import { Monitor, Tablet, Smartphone, RotateCcw, Upload, X } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/branding")({
  component: BrandingPage,
});

const HEADING_FONTS = [
  "Cormorant Garamond", "Libre Baskerville", "Playfair Display", "Merriweather",
  "Lora", "EB Garamond", "DM Serif Display", "Instrument Serif",
  "Space Grotesk", "Syne", "Outfit", "Sora", "Bebas Neue", "Archivo Black",
];
const BODY_FONTS = [
  "Inter", "DM Sans", "Work Sans", "Manrope", "Nunito Sans",
  "IBM Plex Sans", "Karla", "Figtree", "Jakarta Sans", "Source Sans 3",
];

const DEFAULT_COLORS = {
  primary_color: "#0b2340",
  secondary_color: "#8a6d3b",
  accent_color: "#c8a35a",
  color_success: "#16a34a",
  color_warning: "#f59e0b",
  color_danger: "#dc2626",
  color_background: "#faf7f1",
  color_text: "#1a1a1a",
};

const DEFAULT_FONTS = {
  font_heading: "Cormorant Garamond",
  font_body: "Inter",
  button_font: "Inter",
};

type LogoSlot = { key: string; label: string; hint?: string };

const LOGO_SLOTS: LogoSlot[] = [
  { key: "logo_url", label: "Primary logo", hint: "Main brand mark used across the site" },
  { key: "logo_secondary_url", label: "Secondary logo" },
  { key: "header_logo_url", label: "Header logo" },
  { key: "logo_footer_url", label: "Footer logo" },
  { key: "login_logo_url", label: "Login page logo" },
  { key: "portal_logo_url", label: "Portal logo" },
  { key: "logo_mobile_url", label: "Mobile logo" },
  { key: "logo_dark_url", label: "Dark mode logo" },
  { key: "logo_light_url", label: "Light mode logo" },
  { key: "email_logo_url", label: "Email logo" },
  { key: "logo_print_url", label: "Printable report logo" },
];

const FAVICON_SLOTS: LogoSlot[] = [
  { key: "favicon_url", label: "Favicon (PNG/SVG/ICO)" },
  { key: "apple_touch_icon_url", label: "Apple touch icon (180×180)" },
  { key: "android_icon_url", label: "Android icon (192×192)" },
  { key: "pwa_icon_url", label: "PWA icon (512×512)" },
];

const IMAGE_SLOTS: LogoSlot[] = [
  { key: "about_image_url", label: "About image" },
  { key: "admissions_image_url", label: "Admissions image" },
  { key: "principal_photo_url", label: "Principal photo" },
  { key: "gallery_cover_url", label: "Gallery cover" },
  { key: "news_banner_url", label: "News banner" },
  { key: "events_banner_url", label: "Events banner" },
  { key: "contact_banner_url", label: "Contact banner" },
  { key: "login_bg_url", label: "Login background" },
];

const ACCEPT = "image/png,image/jpeg,image/svg+xml,image/webp,image/x-icon,image/vnd.microsoft.icon";
const MAX_BYTES = 10 * 1024 * 1024;

const TABS = [
  { id: "identity", label: "Identity" },
  { id: "logos", label: "Logos" },
  { id: "favicon", label: "Favicon" },
  { id: "colors", label: "Colors" },
  { id: "typography", label: "Typography" },
  { id: "images", label: "Images" },
  { id: "social", label: "Social" },
  { id: "seo", label: "SEO" },
  { id: "email", label: "Email" },
] as const;
type TabId = (typeof TABS)[number]["id"];

function BrandingPage() {
  const s = useSchool();
  const [form, setForm] = useState<Record<string, any>>(s);
  const [tab, setTab] = useState<TabId>("identity");
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => { setForm(s); }, [s.id]);

  const set = (patch: Record<string, any>) => setForm((f) => ({ ...f, ...patch }));

  async function uploadAsset(category: string, file: File): Promise<string | null> {
    if (file.size > MAX_BYTES) {
      setMsg({ kind: "err", text: `${file.name} is larger than 10MB.` });
      return null;
    }
    const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
    const path = `branding/${s.id}/${category}/${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from("school-assets")
      .upload(path, file, { upsert: false, contentType: file.type });
    if (upErr) { setMsg({ kind: "err", text: upErr.message }); return null; }
    const { data: signed } = await supabase.storage
      .from("school-assets")
      .createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
    return signed?.signedUrl ?? null;
  }

  async function onPickFile(key: string, category: string, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMsg(null);
    const url = await uploadAsset(category, file);
    if (url) set({ [key]: url });
  }

  async function save() {
    setSaving(true);
    setMsg(null);
    const patch: Record<string, any> = {};
    // Only include known scalar branding fields to keep the mutation safe.
    const fields = [
      "name", "short_name", "motto", "tagline", "mission", "vision", "history",
      "principal_name", "principal_message", "email", "phone", "whatsapp", "website",
      "address", "postal_address", "opening_hours", "gps_lat", "gps_lng",
      "primary_color", "secondary_color", "accent_color",
      "color_success", "color_warning", "color_danger", "color_background", "color_text",
      "font_heading", "font_body", "button_font",
      "meta_title", "meta_description", "seo_keywords",
      "og_image_url", "twitter_card_image_url", "canonical_url",
      "facebook_url", "instagram_url", "linkedin_url", "youtube_url", "tiktok_url", "twitter_url",
      "email_header_html", "email_footer_html", "email_signature_html",
      ...LOGO_SLOTS.map((s) => s.key),
      ...FAVICON_SLOTS.map((s) => s.key),
      ...IMAGE_SLOTS.map((s) => s.key),
    ];
    for (const key of fields) if (key in form) patch[key] = form[key] ?? null;
    const { error } = await supabase.from("schools").update(patch as never).eq("id", s.id);
    setSaving(false);
    if (error) { setMsg({ kind: "err", text: error.message }); return; }
    setMsg({ kind: "ok", text: "Branding saved. Refreshing to apply…" });
    setTimeout(() => window.location.reload(), 500);
  }

  function resetColors() {
    set(DEFAULT_COLORS);
  }
  function resetFonts() {
    set(DEFAULT_FONTS);
  }
  function resetLogos() {
    const patch: Record<string, null> = {};
    for (const slot of LOGO_SLOTS) patch[slot.key] = null;
    set(patch);
  }
  function resetFavicons() {
    const patch: Record<string, null> = {};
    for (const slot of FAVICON_SLOTS) patch[slot.key] = null;
    set(patch);
  }
  function resetAll() {
    if (!confirm("Reset all branding to defaults? Saved data outside branding is kept.")) return;
    const patch: Record<string, any> = { ...DEFAULT_COLORS, ...DEFAULT_FONTS };
    for (const slot of [...LOGO_SLOTS, ...FAVICON_SLOTS, ...IMAGE_SLOTS]) patch[slot.key] = null;
    set(patch);
  }

  const previewCss = useMemo(() => buildThemeCss(form as any), [form]);
  const fontFamilies = Array.from(new Set([
    ...HEADING_FONTS, ...BODY_FONTS,
    form.font_heading || DEFAULT_FONTS.font_heading,
    form.font_body || DEFAULT_FONTS.font_body,
    form.button_font || DEFAULT_FONTS.button_font,
  ]));
  const fontsHref = `https://fonts.googleapis.com/css2?${fontFamilies
    .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:wght@400;500;600;700`)
    .join("&")}&display=swap`;

  return (
    <div className="max-w-6xl">
      <link rel="stylesheet" href={fontsHref} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.3em] text-secondary">Settings</p>
          <h1 className="font-serif text-3xl text-primary">Branding</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Independent branding for {s.name}. Changes here do not affect other schools or the Brandbridge platform.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={resetAll} className="inline-flex items-center gap-2 rounded-sm border border-border px-3 py-2 text-xs uppercase tracking-widest text-muted-foreground hover:text-primary">
            <RotateCcw className="h-3.5 w-3.5" /> Reset all
          </button>
          <button onClick={save} disabled={saving} className="rounded-sm bg-primary px-5 py-2.5 text-sm text-primary-foreground disabled:opacity-60">
            {saving ? "Saving…" : "Save branding"}
          </button>
        </div>
      </div>
      {msg && (
        <p className={`mt-3 text-sm ${msg.kind === "ok" ? "text-primary" : "text-destructive"}`}>{msg.text}</p>
      )}

      <span className="my-5 block gold-rule" />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        {/* Editor */}
        <div className="min-w-0">
          <div className="flex flex-wrap gap-1 rounded-sm border border-border bg-card p-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`rounded-sm px-3 py-1.5 text-sm ${tab === t.id ? "bg-primary text-primary-foreground" : "text-foreground/70 hover:bg-muted"}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-4 rounded-sm border border-border bg-card p-5">
            {tab === "identity" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="School name" value={form.name ?? ""} onChange={(v) => set({ name: v })} />
                <Field label="Short name" value={form.short_name ?? ""} onChange={(v) => set({ short_name: v })} />
                <Field label="Motto" value={form.motto ?? ""} onChange={(v) => set({ motto: v })} full />
                <Field label="Tagline" value={form.tagline ?? ""} onChange={(v) => set({ tagline: v })} full />
                <Field label="Vision" value={form.vision ?? ""} onChange={(v) => set({ vision: v })} full multi />
                <Field label="Mission" value={form.mission ?? ""} onChange={(v) => set({ mission: v })} full multi />
                <Field label="History" value={form.history ?? ""} onChange={(v) => set({ history: v })} full multi />
                <Field label="Principal name" value={form.principal_name ?? ""} onChange={(v) => set({ principal_name: v })} />
                <Field label="School email" type="email" value={form.email ?? ""} onChange={(v) => set({ email: v })} />
                <Field label="Telephone" value={form.phone ?? ""} onChange={(v) => set({ phone: v })} />
                <Field label="WhatsApp" value={form.whatsapp ?? ""} onChange={(v) => set({ whatsapp: v })} />
                <Field label="Website" value={form.website ?? ""} onChange={(v) => set({ website: v })} full />
                <Field label="Physical address" value={form.address ?? ""} onChange={(v) => set({ address: v })} full multi />
                <Field label="Postal address" value={form.postal_address ?? ""} onChange={(v) => set({ postal_address: v })} full multi />
                <Field label="Latitude" value={form.gps_lat ?? ""} onChange={(v) => set({ gps_lat: v === "" ? null : Number(v) })} />
                <Field label="Longitude" value={form.gps_lng ?? ""} onChange={(v) => set({ gps_lng: v === "" ? null : Number(v) })} />
              </div>
            )}

            {tab === "logos" && (
              <>
                <ResetRow onReset={resetLogos} label="Reset all logos" />
                <div className="grid gap-4 sm:grid-cols-2">
                  {LOGO_SLOTS.map((slot) => (
                    <AssetSlot
                      key={slot.key}
                      slot={slot}
                      value={form[slot.key] ?? null}
                      onPick={(e) => onPickFile(slot.key, "logos", e)}
                      onClear={() => set({ [slot.key]: null })}
                    />
                  ))}
                </div>
              </>
            )}

            {tab === "favicon" && (
              <>
                <ResetRow onReset={resetFavicons} label="Reset all favicons" />
                <p className="mb-3 text-xs text-muted-foreground">
                  Upload the largest square you have (recommended 512×512). Each favicon slot is scoped to this school only.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {FAVICON_SLOTS.map((slot) => (
                    <AssetSlot
                      key={slot.key}
                      slot={slot}
                      value={form[slot.key] ?? null}
                      onPick={(e) => onPickFile(slot.key, "favicons", e)}
                      onClear={() => set({ [slot.key]: null })}
                    />
                  ))}
                </div>
              </>
            )}

            {tab === "colors" && (
              <>
                <ResetRow onReset={resetColors} label="Reset default colors" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <ColorField label="Primary" value={form.primary_color} onChange={(v) => set({ primary_color: v })} />
                  <ColorField label="Secondary" value={form.secondary_color} onChange={(v) => set({ secondary_color: v })} />
                  <ColorField label="Accent" value={form.accent_color} onChange={(v) => set({ accent_color: v })} />
                  <ColorField label="Success" value={form.color_success ?? DEFAULT_COLORS.color_success} onChange={(v) => set({ color_success: v })} />
                  <ColorField label="Warning" value={form.color_warning ?? DEFAULT_COLORS.color_warning} onChange={(v) => set({ color_warning: v })} />
                  <ColorField label="Danger" value={form.color_danger ?? DEFAULT_COLORS.color_danger} onChange={(v) => set({ color_danger: v })} />
                  <ColorField label="Background" value={form.color_background ?? DEFAULT_COLORS.color_background} onChange={(v) => set({ color_background: v })} />
                  <ColorField label="Text" value={form.color_text ?? DEFAULT_COLORS.color_text} onChange={(v) => set({ color_text: v })} />
                </div>
              </>
            )}

            {tab === "typography" && (
              <>
                <ResetRow onReset={resetFonts} label="Reset default fonts" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <FontSelect label="Heading font" value={form.font_heading ?? DEFAULT_FONTS.font_heading} options={HEADING_FONTS} onChange={(v) => set({ font_heading: v })} sample="Excellence in education" size="2xl" />
                  <FontSelect label="Body font" value={form.font_body ?? DEFAULT_FONTS.font_body} options={BODY_FONTS} onChange={(v) => set({ font_body: v })} sample="The quick brown fox jumps over the lazy dog." size="base" />
                  <FontSelect label="Button font" value={form.button_font ?? DEFAULT_FONTS.button_font} options={BODY_FONTS} onChange={(v) => set({ button_font: v })} sample="Apply now" size="sm" />
                </div>
              </>
            )}

            {tab === "images" && (
              <div className="grid gap-4 sm:grid-cols-2">
                {IMAGE_SLOTS.map((slot) => (
                  <AssetSlot
                    key={slot.key}
                    slot={slot}
                    value={form[slot.key] ?? null}
                    onPick={(e) => onPickFile(slot.key, "images", e)}
                    onClear={() => set({ [slot.key]: null })}
                  />
                ))}
              </div>
            )}

            {tab === "social" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Facebook" value={form.facebook_url ?? ""} onChange={(v) => set({ facebook_url: v })} full />
                <Field label="Instagram" value={form.instagram_url ?? ""} onChange={(v) => set({ instagram_url: v })} full />
                <Field label="LinkedIn" value={form.linkedin_url ?? ""} onChange={(v) => set({ linkedin_url: v })} full />
                <Field label="TikTok" value={form.tiktok_url ?? ""} onChange={(v) => set({ tiktok_url: v })} full />
                <Field label="YouTube" value={form.youtube_url ?? ""} onChange={(v) => set({ youtube_url: v })} full />
                <Field label="X (Twitter)" value={form.twitter_url ?? ""} onChange={(v) => set({ twitter_url: v })} full />
              </div>
            )}

            {tab === "seo" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="SEO title" value={form.meta_title ?? ""} onChange={(v) => set({ meta_title: v })} full />
                <Field label="SEO description" value={form.meta_description ?? ""} onChange={(v) => set({ meta_description: v })} full multi />
                <Field label="SEO keywords (comma-separated)" value={form.seo_keywords ?? ""} onChange={(v) => set({ seo_keywords: v })} full />
                <Field label="Canonical URL" value={form.canonical_url ?? ""} onChange={(v) => set({ canonical_url: v })} full />
                <AssetSlot slot={{ key: "og_image_url", label: "Open Graph image" }} value={form.og_image_url ?? null} onPick={(e) => onPickFile("og_image_url", "seo", e)} onClear={() => set({ og_image_url: null })} />
                <AssetSlot slot={{ key: "twitter_card_image_url", label: "Twitter card image" }} value={form.twitter_card_image_url ?? null} onPick={(e) => onPickFile("twitter_card_image_url", "seo", e)} onClear={() => set({ twitter_card_image_url: null })} />
              </div>
            )}

            {tab === "email" && (
              <div className="grid gap-4">
                <AssetSlot slot={{ key: "email_logo_url", label: "Email logo" }} value={form.email_logo_url ?? null} onPick={(e) => onPickFile("email_logo_url", "emails", e)} onClear={() => set({ email_logo_url: null })} />
                <Field label="Email header (HTML allowed)" value={form.email_header_html ?? ""} onChange={(v) => set({ email_header_html: v })} full multi rows={4} />
                <Field label="Email footer (HTML allowed)" value={form.email_footer_html ?? ""} onChange={(v) => set({ email_footer_html: v })} full multi rows={4} />
                <Field label="Email signature (HTML allowed)" value={form.email_signature_html ?? ""} onChange={(v) => set({ email_signature_html: v })} full multi rows={4} />
              </div>
            )}
          </div>
        </div>

        {/* Live preview */}
        <div>
          <div className="sticky top-4">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.3em] text-secondary">Live preview</p>
              <div className="flex overflow-hidden rounded-sm border border-border">
                <button onClick={() => setDevice("desktop")} aria-label="Desktop" className={`p-2 ${device === "desktop" ? "bg-primary text-primary-foreground" : ""}`}><Monitor className="h-4 w-4" /></button>
                <button onClick={() => setDevice("tablet")} aria-label="Tablet" className={`p-2 ${device === "tablet" ? "bg-primary text-primary-foreground" : ""}`}><Tablet className="h-4 w-4" /></button>
                <button onClick={() => setDevice("mobile")} aria-label="Mobile" className={`p-2 ${device === "mobile" ? "bg-primary text-primary-foreground" : ""}`}><Smartphone className="h-4 w-4" /></button>
              </div>
            </div>
            <PreviewFrame device={device} css={previewCss} form={form} />
            <p className="mt-2 text-xs text-muted-foreground">
              Preview uses the colors, fonts and logos above. Save to apply site-wide.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function PreviewFrame({ device, css, form }: { device: "desktop" | "tablet" | "mobile"; css: string; form: Record<string, any> }) {
  const width = device === "desktop" ? "100%" : device === "tablet" ? "640px" : "360px";
  const heading = form.font_heading || DEFAULT_FONTS.font_heading;
  const body = form.font_body || DEFAULT_FONTS.font_body;
  const primary = form.primary_color || DEFAULT_COLORS.primary_color;
  const accent = form.accent_color || DEFAULT_COLORS.accent_color;
  const bg = form.color_background || DEFAULT_COLORS.color_background;
  const text = form.color_text || DEFAULT_COLORS.color_text;
  const logo = form.header_logo_url || form.logo_url;

  return (
    <div className="mt-3 overflow-hidden rounded-sm border border-border bg-muted/40 p-3">
      <style>{css}</style>
      <div
        className="mx-auto overflow-hidden rounded-sm border border-border shadow-sm transition-all"
        style={{ width, maxWidth: "100%", background: bg, color: text, fontFamily: `"${body}", sans-serif` }}
      >
        <div className="flex items-center justify-between px-4 py-3" style={{ background: primary, color: "white" }}>
          <div className="flex items-center gap-2 min-w-0">
            {logo ? (
              <img src={logo} alt="" className="h-7 w-7 rounded-sm object-cover" />
            ) : (
              <div className="h-7 w-7 rounded-sm" style={{ background: accent }} />
            )}
            <span className="truncate text-sm font-medium" style={{ fontFamily: `"${heading}", serif` }}>
              {form.short_name || form.name || "School name"}
            </span>
          </div>
          <span className="hidden sm:inline text-xs opacity-80">Admissions · News · Contact</span>
        </div>
        <div className="p-5">
          <p className="text-[10px] uppercase tracking-[0.3em]" style={{ color: accent }}>{form.tagline || "Est. 1998"}</p>
          <h2 style={{ fontFamily: `"${heading}", serif` }} className="mt-1 text-2xl leading-tight">
            {form.motto || form.meta_title || "Where character meets excellence."}
          </h2>
          <p className="mt-2 text-sm opacity-80">
            {form.meta_description || form.mission || "A brief look at what makes this school special."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="rounded-sm px-3 py-1.5 text-xs font-medium" style={{ background: primary, color: "white" }}>Apply now</button>
            <button className="rounded-sm border px-3 py-1.5 text-xs font-medium" style={{ borderColor: accent, color: primary }}>Learn more</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AssetSlot({ slot, value, onPick, onClear }: { slot: LogoSlot; value: string | null; onPick: (e: ChangeEvent<HTMLInputElement>) => void; onClear: () => void }) {
  return (
    <div className="rounded-sm border border-border bg-background p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-primary">{slot.label}</p>
          {slot.hint && <p className="truncate text-xs text-muted-foreground">{slot.hint}</p>}
        </div>
        {value && (
          <button onClick={onClear} className="text-muted-foreground hover:text-destructive" aria-label="Clear">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      <div className="mt-2 flex items-center gap-3">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-sm border border-dashed border-border bg-muted/40">
          {value ? (
            <img src={value} alt="" className="h-full w-full object-contain" />
          ) : (
            <Upload className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-sm border border-border px-3 py-1.5 text-xs uppercase tracking-widest text-muted-foreground hover:text-primary">
          <Upload className="h-3.5 w-3.5" />
          {value ? "Replace" : "Upload"}
          <input type="file" accept={ACCEPT} className="hidden" onChange={onPick} />
        </label>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", full, multi, rows = 3 }: { label: string; value: string | number; onChange: (v: string) => void; type?: string; full?: boolean; multi?: boolean; rows?: number }) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <label className="text-xs uppercase tracking-widest text-secondary">{label}</label>
      {multi ? (
        <textarea rows={rows} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" />
      ) : (
        <input type={type} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" />
      )}
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-secondary">{label}</label>
      <div className="mt-1 flex items-center gap-2">
        <input type="color" value={value || "#000000"} onChange={(e) => onChange(e.target.value)} className="h-10 w-14 shrink-0 cursor-pointer rounded-sm border border-input bg-background" />
        <input type="text" value={value} onChange={(e) => onChange(e.target.value)} className="w-full min-w-0 rounded-sm border border-input bg-background px-3 py-2 text-sm font-mono" />
      </div>
    </div>
  );
}

function FontSelect({ label, value, options, onChange, sample, size }: { label: string; value: string; options: string[]; onChange: (v: string) => void; sample: string; size: "sm" | "base" | "2xl" }) {
  const sizeClass = size === "2xl" ? "text-2xl" : size === "base" ? "text-base" : "text-sm";
  const isSerif = HEADING_FONTS.includes(value);
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-secondary">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm">
        {options.map((f) => <option key={f} value={f}>{f}</option>)}
      </select>
      <p className={`mt-2 ${sizeClass}`} style={{ fontFamily: `"${value}", ${isSerif ? "serif" : "sans-serif"}` }}>{sample}</p>
    </div>
  );
}

function ResetRow({ onReset, label }: { onReset: () => void; label: string }): ReactNode {
  return (
    <div className="mb-4 flex justify-end">
      <button onClick={onReset} className="inline-flex items-center gap-2 rounded-sm border border-border px-3 py-1.5 text-xs uppercase tracking-widest text-muted-foreground hover:text-primary">
        <RotateCcw className="h-3.5 w-3.5" /> {label}
      </button>
    </div>
  );
}
