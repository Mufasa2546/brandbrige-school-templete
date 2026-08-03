import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";

export const Route = createFileRoute("/_authenticated/admin/settings")({
  component: Settings,
});

const HEADING_FONTS = [
  "Cormorant Garamond",
  "Libre Baskerville",
  "Playfair Display",
  "Merriweather",
  "Lora",
  "EB Garamond",
  "DM Serif Display",
  "Instrument Serif",
  "Space Grotesk",
  "Syne",
  "Outfit",
  "Sora",
  "Bebas Neue",
  "Archivo Black",
];
const BODY_FONTS = [
  "Inter",
  "DM Sans",
  "Work Sans",
  "Manrope",
  "Nunito Sans",
  "IBM Plex Sans",
  "Karla",
  "Figtree",
  "Jakarta Sans",
  "Source Sans 3",
];

function Settings() {
  const s = useSchool();
  const [form, setForm] = useState<any>(s);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { setForm(s); }, [s.id]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const patch = {
      name: form.name, short_name: form.short_name, motto: form.motto, mission: form.mission, vision: form.vision,
      history: form.history, address: form.address, phone: form.phone, email: form.email, whatsapp: form.whatsapp,
      opening_hours: form.opening_hours, principal_name: form.principal_name, principal_message: form.principal_message,
      primary_color: form.primary_color, secondary_color: form.secondary_color, accent_color: form.accent_color,
      meta_title: form.meta_title, meta_description: form.meta_description,
      font_heading: form.font_heading, font_body: form.font_body,
    };
    const { error } = await supabase.from("schools").update(patch).eq("id", s.id);
    if (error) { setMsg(error.message); return; }
    setMsg("Saved. Reloading to apply theme…");
    setTimeout(() => window.location.reload(), 400);
  }


  const headingFont = form.font_heading || "Cormorant Garamond";
  const bodyFont = form.font_body || "Inter";
  const fontFamilies = Array.from(new Set([...HEADING_FONTS, ...BODY_FONTS, headingFont, bodyFont]));
  const fontsHref = `https://fonts.googleapis.com/css2?${fontFamilies
    .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:wght@400;500;600;700`)
    .join("&")}&display=swap`;

  return (
    <div className="max-w-4xl">
      <link rel="stylesheet" href={fontsHref} />
      <h1 className="font-serif text-3xl text-primary">School settings</h1>
      <span className="my-4 block gold-rule" />
      <form onSubmit={save} className="grid gap-4 rounded-sm border border-border bg-card p-6 sm:grid-cols-2">
        <F label="Name" v={form.name} on={(v)=>setForm({...form,name:v})} />
        <F label="Short name" v={form.short_name ?? ""} on={(v)=>setForm({...form,short_name:v})} />
        <F label="Motto" v={form.motto ?? ""} on={(v)=>setForm({...form,motto:v})} col />
        <F label="Mission" v={form.mission ?? ""} on={(v)=>setForm({...form,mission:v})} col multi />
        <F label="Vision" v={form.vision ?? ""} on={(v)=>setForm({...form,vision:v})} col multi />
        <F label="History" v={form.history ?? ""} on={(v)=>setForm({...form,history:v})} col multi />
        <F label="Principal" v={form.principal_name ?? ""} on={(v)=>setForm({...form,principal_name:v})} />
        <F label="Email" v={form.email ?? ""} on={(v)=>setForm({...form,email:v})} />
        <F label="Phone" v={form.phone ?? ""} on={(v)=>setForm({...form,phone:v})} />
        <F label="WhatsApp" v={form.whatsapp ?? ""} on={(v)=>setForm({...form,whatsapp:v})} />
        <F label="Address" v={form.address ?? ""} on={(v)=>setForm({...form,address:v})} col />
        <F label="Opening hours" v={form.opening_hours ?? ""} on={(v)=>setForm({...form,opening_hours:v})} col />
        <F label="Principal message" v={form.principal_message ?? ""} on={(v)=>setForm({...form,principal_message:v})} col multi />
        <F label="Primary color (#hex)" v={form.primary_color} on={(v)=>setForm({...form,primary_color:v})} />
        <F label="Secondary color (#hex)" v={form.secondary_color} on={(v)=>setForm({...form,secondary_color:v})} />
        <F label="Accent color (#hex)" v={form.accent_color} on={(v)=>setForm({...form,accent_color:v})} />
        <F label="Meta title" v={form.meta_title ?? ""} on={(v)=>setForm({...form,meta_title:v})} col />
        <F label="Meta description" v={form.meta_description ?? ""} on={(v)=>setForm({...form,meta_description:v})} col multi />

        <div className="sm:col-span-2 mt-2 rounded-sm border border-border bg-background p-4">
          <h3 className="font-serif text-lg text-primary">Typography</h3>
          <p className="text-xs text-muted-foreground">Choose fonts for headings and body text. Changes apply site-wide after refresh.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs uppercase tracking-widest text-secondary">Heading font</label>
              <select
                value={headingFont}
                onChange={(e)=>setForm({...form,font_heading:e.target.value})}
                className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm"
              >
                {HEADING_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
              <p className="mt-2 text-2xl" style={{ fontFamily: `"${headingFont}", serif` }}>
                The quick brown fox
              </p>
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest text-secondary">Body font</label>
              <select
                value={bodyFont}
                onChange={(e)=>setForm({...form,font_body:e.target.value})}
                className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm"
              >
                {BODY_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
              <p className="mt-2 text-base" style={{ fontFamily: `"${bodyFont}", sans-serif` }}>
                The quick brown fox jumps over the lazy dog.
              </p>
            </div>
          </div>
        </div>

        <div className="sm:col-span-2 flex items-center gap-4">
          <button className="rounded-sm bg-primary px-5 py-2.5 text-sm text-primary-foreground">Save settings</button>
          {msg && <p className="text-sm text-primary">{msg}</p>}
        </div>
      </form>
    </div>
  );
}

function F({ label, v, on, col, multi }: { label: string; v: string; on: (v:string)=>void; col?: boolean; multi?: boolean }) {
  return (
    <div className={col ? "sm:col-span-2" : ""}>
      <label className="text-xs uppercase tracking-widest text-secondary">{label}</label>
      {multi
        ? <textarea rows={3} value={v} onChange={(e)=>on(e.target.value)} className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" />
        : <input value={v} onChange={(e)=>on(e.target.value)} className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" />
      }
    </div>
  );
}
