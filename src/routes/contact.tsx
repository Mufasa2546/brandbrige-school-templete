import { createFileRoute } from "@tanstack/react-router";
import { SiteShell, PageHero } from "@/components/site/SiteShell";
import { Mail, MapPin, Phone, MessageCircle } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { useSchool } from "@/lib/school-hook";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  subject: z.string().trim().min(2).max(200),
  message: z.string().trim().min(10).max(2000),
});

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [{ title: "Contact" }, { name: "description", content: "Get in touch with the school." }] }),
  component: Contact,
});

function Contact() {
  const s = useSchool();
  const [status, setStatus] = useState<null | "ok" | "err">(null);
  return (
    <SiteShell>
      <PageHero eyebrow="Contact" title="We'd love to hear from you" />
      <section className="container-page grid gap-12 py-16 md:grid-cols-2">
        <div className="space-y-4 text-foreground/85">
          {s.address && <p className="flex items-start gap-3"><MapPin className="mt-1 h-5 w-5 shrink-0 text-accent" />{s.address}</p>}
          {s.phone && <p className="flex items-center gap-3"><Phone className="h-5 w-5 shrink-0 text-accent" />{s.phone}</p>}
          {s.email && <p className="flex items-center gap-3"><Mail className="h-5 w-5 shrink-0 text-accent" />{s.email}</p>}
          {s.whatsapp && <p className="flex items-center gap-3"><MessageCircle className="h-5 w-5 shrink-0 text-accent" />WhatsApp: {s.whatsapp}</p>}
          {s.opening_hours && <p className="text-sm text-muted-foreground">Office hours: {s.opening_hours}</p>}
          {s.maps_url && (
            <div className="crest-frame mt-6 aspect-video overflow-hidden rounded-sm">
              <iframe src={s.maps_url} title="Location" className="h-full w-full" loading="lazy" />
            </div>
          )}
        </div>
        <form
          className="rounded-sm border border-border bg-card p-6"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const parsed = schema.safeParse(Object.fromEntries(fd));
            if (!parsed.success) { setStatus("err"); return; }
            // In this v1, form submissions log to console. Wire to Cloud in v2.
            console.log("contact form", parsed.data);
            setStatus("ok");
            (e.currentTarget as HTMLFormElement).reset();
          }}
        >
          <h2 className="font-serif text-2xl text-primary">Send a message</h2>
          <span className="my-4 block gold-rule" />
          <div className="grid gap-4">
            <Field label="Name" name="name" />
            <Field label="Email" name="email" type="email" />
            <Field label="Subject" name="subject" />
            <div>
              <label className="text-xs uppercase tracking-widest text-secondary">Message</label>
              <textarea name="message" rows={5} required className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <button type="submit" className="rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground">Send message</button>
            {status === "ok" && <p className="text-sm text-primary">Thank you — we'll be in touch.</p>}
            {status === "err" && <p className="text-sm text-destructive">Please check your entries and try again.</p>}
          </div>
        </form>
      </section>
    </SiteShell>
  );
}

function Field({ label, name, type = "text" }: { label: string; name: string; type?: string }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-secondary">{label}</label>
      <input name={name} type={type} required className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
    </div>
  );
}
