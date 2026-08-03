import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Mail, MessageCircle, Phone, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export type LeadKind = "demo" | "package";

export type LeadContact = {
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
};

type Props = {
  open: boolean;
  kind: LeadKind;
  packageName?: string | null;
  contact?: LeadContact;
  onClose: () => void;
};

type FormState = {
  full_name: string;
  school_name: string;
  position: string;
  phone: string;
  whatsapp: string;
  email: string;
  student_count: string;
  city: string;
  preferred_date: string;
  preferred_time: string;
  message: string;
};

const EMPTY: FormState = {
  full_name: "", school_name: "", position: "", phone: "", whatsapp: "", email: "",
  student_count: "", city: "", preferred_date: "", preferred_time: "", message: "",
};

const POSITIONS = ["Headmaster / Head Teacher", "Director", "ICT Officer", "Administrator", "Owner", "Bursar / Finance", "Other"];

function waHref(number?: string | null, text?: string) {
  const digits = (number ?? "").replace(/[^\d]/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function LeadDialog({ open, kind, packageName, contact, onClose }: Props) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) { setForm(EMPTY); setDone(false); setError(null); }
  }, [open, kind, packageName]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isDemo = kind === "demo";
  const title = isDemo ? "Book a demo" : `Get started — ${packageName ?? "Package"}`;
  const wa = waHref(contact?.whatsapp ?? contact?.phone, isDemo ? "Hello Brandbridge, I would like to book a demo." : `Hello Brandbridge, I am interested in the ${packageName} package.`);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const name = form.full_name.trim();
    const email = form.email.trim();
    if (name.length < 2 || name.length > 120) { setError("Please enter your full name."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) { setError("Please enter a valid email address."); return; }
    setBusy(true);
    const { error: err } = await supabase.from("platform_leads").insert({
      kind,
      full_name: name.slice(0, 120),
      school_name: form.school_name.trim().slice(0, 160) || null,
      position: form.position.trim().slice(0, 120) || null,
      phone: form.phone.trim().slice(0, 40) || null,
      whatsapp: form.whatsapp.trim().slice(0, 40) || null,
      email,
      student_count: form.student_count ? Math.max(0, Math.min(100000, Number(form.student_count) || 0)) : null,
      city: form.city.trim().slice(0, 120) || null,
      preferred_date: form.preferred_date || null,
      preferred_time: form.preferred_time || null,
      package: packageName ?? null,
      message: form.message.trim().slice(0, 2000) || null,
    });
    setBusy(false);
    if (err) { setError("We could not send your request. Please try again or contact us directly."); return; }
    setDone(true);
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-foreground/60 p-3 backdrop-blur-sm sm:items-center sm:p-6">
      <div className="relative w-full max-w-2xl rounded-sm border border-border bg-card shadow-xl">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-5 py-4">
          <h2 className="truncate font-serif text-xl text-primary sm:text-2xl">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-sm border border-border text-muted-foreground hover:bg-muted">
            <X className="h-4 w-4" />
          </button>
        </div>

        {done ? (
          <div className="px-5 py-10 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-accent" />
            <p className="mt-4 font-serif text-2xl text-primary">Thank you.</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Our team will contact you shortly{form.preferred_date ? ` regarding your preferred date (${form.preferred_date})` : ""}.
            </p>
            <button type="button" onClick={onClose} className="mt-6 inline-flex min-h-11 items-center rounded-sm bg-primary px-6 py-2 text-xs font-medium uppercase tracking-[0.2em] text-primary-foreground">
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="max-h-[75vh] space-y-4 overflow-y-auto px-5 py-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" required value={form.full_name} onChange={(v) => setForm({ ...form, full_name: v })} />
              <Field label="School name" value={form.school_name} onChange={(v) => setForm({ ...form, school_name: v })} />
              <Field label="Email" type="email" required value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
              <Field label="Phone number" type="tel" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />

              {isDemo && (
                <>
                  <div className="min-w-0">
                    <label className="mb-1 block text-xs uppercase tracking-widest text-muted-foreground">Position</label>
                    <select
                      value={form.position}
                      onChange={(e) => setForm({ ...form, position: e.target.value })}
                      className="min-h-11 w-full rounded-sm border border-border bg-background px-3 py-2 text-sm"
                    >
                      <option value="">Select…</option>
                      {POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <Field label="WhatsApp number" type="tel" value={form.whatsapp} onChange={(v) => setForm({ ...form, whatsapp: v })} />
                  <Field label="Number of students" type="number" value={form.student_count} onChange={(v) => setForm({ ...form, student_count: v })} />
                  <Field label="City" value={form.city} onChange={(v) => setForm({ ...form, city: v })} />
                  <Field label="Preferred demo date" type="date" value={form.preferred_date} onChange={(v) => setForm({ ...form, preferred_date: v })} />
                  <Field label="Preferred demo time" type="time" value={form.preferred_time} onChange={(v) => setForm({ ...form, preferred_time: v })} />
                </>
              )}

              {!isDemo && (
                <div className="min-w-0">
                  <label className="mb-1 block text-xs uppercase tracking-widest text-muted-foreground">Selected package</label>
                  <input readOnly value={packageName ?? ""} className="min-h-11 w-full rounded-sm border border-border bg-muted px-3 py-2 text-sm" />
                </div>
              )}
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs uppercase tracking-widest text-muted-foreground">Message</label>
              <textarea
                rows={3}
                maxLength={2000}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full rounded-sm border border-border bg-background px-3 py-2 text-sm"
              />
            </div>

            {error && <p className="rounded-sm border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

            <div className="flex flex-wrap gap-2 pt-1">
              <button type="submit" disabled={busy} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-sm bg-accent px-5 py-2 text-xs font-medium uppercase tracking-[0.2em] text-accent-foreground disabled:opacity-60 sm:flex-none">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {isDemo ? "Request demo" : "Send enquiry"}
              </button>
              {wa && (
                <a href={wa} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border border-border px-4 py-2 text-xs uppercase tracking-[0.15em] text-foreground/80 hover:bg-muted">
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </a>
              )}
              {contact?.phone && (
                <a href={`tel:${contact.phone}`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border border-border px-4 py-2 text-xs uppercase tracking-[0.15em] text-foreground/80 hover:bg-muted">
                  <Phone className="h-4 w-4" /> Call us
                </a>
              )}
              {contact?.email && (
                <a href={`mailto:${contact.email}`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border border-border px-4 py-2 text-xs uppercase tracking-[0.15em] text-foreground/80 hover:bg-muted">
                  <Mail className="h-4 w-4" /> Email us
                </a>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", required }: { label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean }) {
  return (
    <div className="min-w-0">
      <label className="mb-1 block text-xs uppercase tracking-widest text-muted-foreground">
        {label}{required && <span className="text-destructive"> *</span>}
      </label>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-11 w-full rounded-sm border border-border bg-background px-3 py-2 text-sm"
      />
    </div>
  );
}
