import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight, Bus, Building2, BookOpen, CalendarCheck, CheckCircle2, ClipboardList, CreditCard,
  Facebook, Globe, GraduationCap, Home as HomeIcon, Infinity as InfinityIcon, Instagram, Layers,
  Library, Linkedin, Mail, MapPin, MessageCircle, Menu, Palette, Phone, PieChart, ShieldCheck,
  Sparkles, Users, X, Youtube, Zap, Clock,
} from "lucide-react";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { SchoolSwitcher } from "@/components/site/SchoolSwitcher";
import { supabase } from "@/integrations/supabase/client";
import { LeadDialog, type LeadKind } from "@/components/platform/LeadDialog";
import { schoolPublicUrl } from "@/lib/tenant-switch";

const FEATURES = [
  { icon: Globe, title: "Unlimited school sites", desc: "One installation, hundreds of schools — each with its own subdomain, custom domain, branding, and data." },
  { icon: Palette, title: "Independent branding", desc: "Every school controls its own logo, colours, fonts, hero and content. No cross-contamination." },
  { icon: ShieldCheck, title: "Row-level isolation", desc: "Every record is scoped by school under Postgres row-level security. Schools never see each other's data." },
  { icon: Zap, title: "Instant onboarding", desc: "The wizard provisions subdomain, admin, portals, storage, academic year and pages in one click." },
  { icon: Layers, title: "Modular pricing", desc: "Bronze / Silver / Gold / Enterprise tiers. Enable Finance, Library, Transport, Hostel and more per school." },
  { icon: Sparkles, title: "White-label ready", desc: "Portal logos, email logos, PDF branding — every touchpoint carries the school's identity." },
];

const MODULES = [
  { icon: Users, title: "Parent portal", desc: "Guardians track attendance, results, homework, fees and school notices for each child." },
  { icon: GraduationCap, title: "Student portal", desc: "Timetables, homework submissions, marks, report cards and library loans in one place." },
  { icon: ClipboardList, title: "Teacher portal", desc: "Publish homework, capture marks, mark attendance and message parents." },
  { icon: CreditCard, title: "Finance & fees", desc: "Fee structures, invoices, payments, balances and statements per term." },
  { icon: BookOpen, title: "Exams & results", desc: "Assessments, weighting, mark entry, grading and printable result slips." },
  { icon: CalendarCheck, title: "Attendance", desc: "Daily and per-class registers with instant parent visibility." },
  { icon: Building2, title: "Admissions", desc: "Enquiries, applications and enrolment straight from the public website." },
  { icon: Library, title: "Library", desc: "Catalogue, copies, loans and returns tracked per student." },
  { icon: Bus, title: "Transport", desc: "Routes, stops, vehicles and student assignments with pickup times." },
  { icon: HomeIcon, title: "Hostel", desc: "Hostels, rooms, capacity and boarder check-in / check-out." },
  { icon: MessageCircle, title: "Communication", desc: "Announcements, targeted messages and school-wide notices." },
  { icon: PieChart, title: "Reports & analytics", desc: "Enrolment, attendance, performance and revenue insight per school." },
];

const PLATFORM_POINTS = [
  { icon: Globe, title: "Custom domains", desc: "Run on yourschool.ac.zw or a free Brandbridge subdomain, with SSL handled for you." },
  { icon: ShieldCheck, title: "Data security", desc: "Role-based access, encrypted transport and per-school isolation enforced in the database." },
  { icon: Layers, title: "Cloud hosting", desc: "Managed, backed-up cloud infrastructure — no servers to buy, patch or babysit." },
];

const TIERS = [
  { tier: "Bronze", price: "$29", per: "/school / mo", perks: ["Public website", "News, events, gallery", "Admissions module", "1 GB storage"] },
  { tier: "Silver", price: "$79", per: "/school / mo", perks: ["Everything in Bronze", "Full student portal", "Homework + attendance", "Fees & finance", "10 GB storage"], featured: true },
  { tier: "Gold", price: "$149", per: "/school / mo", perks: ["Everything in Silver", "Library, Transport, Hostel", "Medical & Alumni", "Custom domain + SSL", "50 GB storage"] },
  { tier: "Enterprise", price: "Custom", per: "", perks: ["Dedicated support", "SLA + priority", "SSO integrations", "Unlimited storage"] },
];

const NAV = [
  { href: "#home", label: "Home" },
  { href: "#features", label: "Features" },
  { href: "#pricing", label: "Pricing" },
  { href: "#solutions", label: "Solutions" },
  { href: "#schools", label: "Schools" },
  { href: "#about", label: "About" },
  { href: "#contact", label: "Contact" },
];

export type PlatformSlide = { path: string; caption?: string | null };
type DefaultSlide = { url: string; caption?: string | null };
export type PlatformSettingsRow = {
  tagline: string | null;
  hero_title: string | null;
  hero_subtitle: string | null;
  cta_primary_label: string | null;
  cta_primary_href: string | null;
  cta_secondary_label: string | null;
  cta_secondary_href: string | null;
  slides: PlatformSlide[] | null;
  font_heading?: string | null;
  font_body?: string | null;
  primary_color?: string | null;
  accent_color?: string | null;
  contact_email?: string | null;
  support_phone?: string | null;
  whatsapp_number?: string | null;
  office_address?: string | null;
  business_hours?: string | null;
  footer_text?: string | null;
  facebook_url?: string | null;
  instagram_url?: string | null;
  linkedin_url?: string | null;
  youtube_url?: string | null;
  tiktok_url?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  default_slides?: DefaultSlide[] | null;
  logo_url?: string | null;
  favicon_url?: string | null;
  site_domain?: string | null;
};

export function platformAssetUrl(path: string) {
  return `/api/public/platform-asset/${path.split("/").map(encodeURIComponent).join("/")}`;
}

type HeroSlide = { src: string; caption?: string | null };

export const platformSettingsQuery = queryOptions({
  queryKey: ["platform_settings"],
  queryFn: async () => {
    const { data } = await supabase
      .from("platform_settings")
      .select(
        "id,tagline,hero_title,hero_subtitle,cta_primary_label,cta_primary_href,cta_secondary_label,cta_secondary_href,slides,default_slides,updated_at,font_heading,font_body,primary_color,accent_color,contact_email,support_phone,footer_text,facebook_url,instagram_url,linkedin_url,youtube_url,tiktok_url,meta_title,meta_description,logo_url,favicon_url,site_domain,whatsapp_number,office_address,business_hours",
      )
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return (data ?? null) as PlatformSettingsRow | null;
  },
  staleTime: 60_000,
});

const platformSchoolsQuery = queryOptions({
  queryKey: ["platform_schools_showcase"],
  queryFn: async () => {
    const { data } = await supabase
      .from("schools")
      .select("id, name, slug, short_name, logo_url, city, country, subdomain")
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(12);
    return data ?? [];
  },
  staleTime: 60_000,
});

function waLink(number?: string | null, text?: string) {
  const digits = (number ?? "").replace(/[^\d]/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function PlatformLanding() {
  const { data: settings } = useSuspenseQuery(platformSettingsQuery);
  const [lead, setLead] = useState<{ kind: LeadKind; pkg?: string | null } | null>(null);

  const tagline = settings?.tagline || "Brandbridge SaaS";
  const heroTitle = settings?.hero_title || "The multi-tenant school platform.";
  const heroSubtitle = settings?.hero_subtitle || "Launch a beautiful, secure school website and full management system in minutes. One codebase, unlimited schools, isolated data — every school on its own subdomain or custom domain.";
  const uploaded: HeroSlide[] = (settings?.slides ?? []).filter((s) => s && s.path).map((s) => ({ src: platformAssetUrl(s.path), caption: s.caption }));
  const defaults: HeroSlide[] = (settings?.default_slides ?? []).filter((s) => s && s.url).map((s) => ({ src: s.url, caption: s.caption }));
  const slides: HeroSlide[] = uploaded.length > 0 ? uploaded : defaults;

  const email = settings?.contact_email || "hello@brandbridgeweb.site";
  const phone = settings?.support_phone || null;
  const whatsapp = settings?.whatsapp_number || settings?.support_phone || null;
  const contact = { email, phone, whatsapp };
  const wa = waLink(whatsapp, "Hello Brandbridge, I would like to know more about your school platform.");

  const fontHeading = settings?.font_heading || "Cormorant Garamond";
  const fontBody = settings?.font_body || "Inter";
  const primaryColor = settings?.primary_color;
  const accentColor = settings?.accent_color;

  const fontsHref = useMemo(() => {
    const families = Array.from(new Set([fontHeading, fontBody].filter(Boolean)));
    return `https://fonts.googleapis.com/css2?${families
      .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:wght@400;500;600;700`)
      .join("&")}&display=swap`;
  }, [fontHeading, fontBody]);

  const styleVars = {
    ...(primaryColor ? ({ "--platform-primary": primaryColor } as any) : {}),
    ...(accentColor ? ({ "--platform-accent": accentColor } as any) : {}),
    ["--font-heading" as any]: `"${fontHeading}", serif`,
    ["--font-body" as any]: `"${fontBody}", sans-serif`,
    ["--font-serif" as any]: `"${fontHeading}", serif`,
    ["--font-sans" as any]: `"${fontBody}", sans-serif`,
    fontFamily: `"${fontBody}", sans-serif`,
  } as React.CSSProperties;

  return (
    <div id="home" className="min-h-dvh bg-parchment text-foreground" style={styleVars}>
      <link rel="stylesheet" href={fontsHref} />
      {settings?.favicon_url && <link rel="icon" href={settings.favicon_url} />}
      <PlatformHeader logoUrl={settings?.logo_url ?? null} onBookDemo={() => setLead({ kind: "demo" })} />

      <section className="relative isolate overflow-hidden bg-primary text-primary-foreground" style={primaryColor ? { backgroundColor: primaryColor } : undefined}>
        <SlideshowBackground slides={slides} />
        <div className="container-page relative py-20 md:py-32">
          <p className="text-[11px] uppercase tracking-[0.3em] text-accent sm:text-xs" style={accentColor ? { color: accentColor } : undefined}>{tagline}</p>
          <h1 className="mt-4 max-w-3xl font-serif text-4xl leading-tight sm:text-5xl md:text-7xl">
            {heroTitle}
          </h1>
          <span className="my-6 block gold-rule" />
          <p className="max-w-2xl text-base text-primary-foreground/85 sm:text-lg">{heroSubtitle}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              onClick={() => setLead({ kind: "demo" })}
              className="btn-shine inline-flex min-h-11 items-center justify-center gap-2 rounded-sm bg-accent px-6 py-3 text-xs font-medium uppercase tracking-[0.2em] text-accent-foreground sm:text-sm"
            >
              Get started <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setLead({ kind: "demo" })}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border border-accent/60 px-6 py-3 text-xs font-medium uppercase tracking-[0.2em] text-accent hover:bg-accent/10 sm:text-sm"
            >
              Book a demo
            </button>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            <HeroStat value="1" label="codebase" />
            <HeroStat icon={InfinityIcon} label="schools" />
            <HeroStat value="100%" label="data isolation" />
          </div>
        </div>
      </section>

      {/* What Brandbridge is */}
      <section id="about" className="border-b border-border/60 bg-card py-16 md:py-20">
        <div className="container-page grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.3em] text-secondary">What is Brandbridge</p>
            <h2 className="mt-2 font-serif text-3xl text-primary sm:text-4xl md:text-5xl">A complete school website &amp; management platform</h2>
            <span className="my-6 block gold-rule" />
            <p className="max-w-2xl text-sm text-foreground/80 sm:text-base">
              Brandbridge gives every school a professional public website and a full management system behind it —
              admissions, attendance, homework, exams, fees, library, transport, hostel and communication — delivered
              from one secure cloud platform. Groups and trusts can run many schools side by side, each with its own
              domain, branding, staff and data.
            </p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {["Live in days, not months", "No servers or IT team required", "Works on any phone, tablet or laptop", "Parents, students and staff in one system"].map((b) => (
                <li key={b} className="flex gap-2 text-sm text-foreground/80">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" /> {b}
                </li>
              ))}
            </ul>
          </div>
          <div className="grid gap-4 self-start">
            {PLATFORM_POINTS.map((p) => (
              <article key={p.title} className="rounded-sm border border-border bg-parchment/40 p-5">
                <p.icon className="h-6 w-6 text-accent" />
                <h3 className="mt-3 font-serif text-lg text-primary">{p.title}</h3>
                <p className="mt-1 text-sm text-foreground/75">{p.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="border-b border-border/60 bg-parchment/60 py-16 md:py-20">
        <div className="container-page">
          <p className="text-xs uppercase tracking-[0.3em] text-secondary">Why Brandbridge</p>
          <h2 className="mt-2 max-w-3xl font-serif text-3xl text-primary sm:text-4xl md:text-5xl">Built for scale, isolated by design</h2>
          <span className="my-6 block gold-rule" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <article key={f.title} className="rounded-sm border border-border bg-card p-6">
                <f.icon className="h-7 w-7 text-accent" />
                <h3 className="mt-4 font-serif text-xl text-primary">{f.title}</h3>
                <p className="mt-2 text-sm text-foreground/75">{f.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="solutions" className="border-b border-border/60 bg-card py-16 md:py-20">
        <div className="container-page">
          <p className="text-xs uppercase tracking-[0.3em] text-secondary">Solutions</p>
          <h2 className="mt-2 font-serif text-3xl text-primary sm:text-4xl md:text-5xl">Every part of the school, covered</h2>
          <span className="my-6 block gold-rule" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {MODULES.map((m) => (
              <article key={m.title} className="rounded-sm border border-border bg-parchment/40 p-5">
                <m.icon className="h-6 w-6 shrink-0 text-accent" />
                <h3 className="mt-3 font-serif text-lg text-primary">{m.title}</h3>
                <p className="mt-1 text-sm text-foreground/75">{m.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <SchoolsShowcase />

      <section id="pricing" className="bg-parchment/60 py-16 md:py-20">
        <div className="container-page">
          <p className="text-xs uppercase tracking-[0.3em] text-secondary">Pricing</p>
          <h2 className="mt-2 font-serif text-3xl text-primary sm:text-4xl md:text-5xl">One platform, four tiers</h2>
          <span className="my-6 block gold-rule" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TIERS.map((t) => (
              <div key={t.tier} className={`flex flex-col rounded-sm border p-6 ${t.featured ? "border-accent bg-primary text-primary-foreground shadow-lg" : "border-border bg-card"}`}>
                <p className={`text-xs uppercase tracking-[0.2em] ${t.featured ? "text-accent" : "text-secondary"}`}>{t.tier}</p>
                <p className="mt-3 font-serif text-3xl sm:text-4xl">
                  {t.price}<span className={`ml-1 text-xs ${t.featured ? "text-primary-foreground/70" : "text-muted-foreground"}`}>{t.per}</span>
                </p>
                <ul className="mt-5 flex-1 space-y-2 text-sm">
                  {t.perks.map((p) => (
                    <li key={p} className="flex gap-2">
                      <CheckCircle2 className={`h-4 w-4 shrink-0 ${t.featured ? "text-accent" : "text-secondary"}`} />
                      <span className={t.featured ? "text-primary-foreground/90" : "text-foreground/80"}>{p}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => setLead({ kind: "package", pkg: t.tier })}
                  className={`mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-sm px-4 py-2 text-xs font-medium uppercase tracking-[0.18em] ${
                    t.featured ? "bg-accent text-accent-foreground" : "border border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground"
                  }`}
                >
                  Get started
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-primary py-16 text-primary-foreground md:py-20">
        <div className="container-page text-center">
          <Building2 className="mx-auto h-10 w-10 text-accent" />
          <h2 className="mt-4 font-serif text-3xl sm:text-4xl md:text-5xl">Ready to launch your school online?</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-primary-foreground/80 sm:text-base">
            Book a live demo and see the website, portals and admin dashboard running with your school's name on them.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
            <button type="button" onClick={() => setLead({ kind: "demo" })} className="inline-flex min-h-11 items-center justify-center rounded-sm bg-accent px-6 py-3 text-xs font-medium uppercase tracking-[0.2em] text-accent-foreground sm:text-sm">
              Book a demo
            </button>
            <a href={`mailto:${email}`} className="inline-flex min-h-11 items-center justify-center rounded-sm border border-accent/60 px-6 py-3 text-xs font-medium uppercase tracking-[0.2em] text-accent hover:bg-accent/10 sm:text-sm">
              Talk to sales
            </a>
          </div>
        </div>
      </section>

      <ContactSection settings={settings} onBookDemo={() => setLead({ kind: "demo" })} />

      <PlatformFooter settings={settings} onBookDemo={() => setLead({ kind: "demo" })} />

      {wa && (
        <a
          href={wa}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat on WhatsApp"
          className="fixed bottom-5 right-4 z-50 grid h-12 w-12 place-items-center rounded-full bg-accent text-accent-foreground shadow-lg"
        >
          <MessageCircle className="h-5 w-5" />
        </a>
      )}

      <LeadDialog
        open={lead !== null}
        kind={lead?.kind ?? "demo"}
        packageName={lead?.pkg ?? null}
        contact={contact}
        onClose={() => setLead(null)}
      />
    </div>
  );
}

function HeroStat({ value, icon: Icon, label }: { value?: string; icon?: typeof InfinityIcon; label: string }) {
  return (
    <div className="min-w-0">
      {Icon ? (
        <Icon className="h-10 w-10 text-accent sm:h-12 sm:w-12" strokeWidth={1.5} aria-label="Unlimited" />
      ) : (
        <p className="font-serif text-4xl text-accent sm:text-5xl">{value}</p>
      )}
      <p className="mt-1 text-[11px] uppercase tracking-widest text-primary-foreground/70">{label}</p>
    </div>
  );
}

function SchoolsShowcase() {
  const { data: schools } = useQuery(platformSchoolsQuery);
  if (!schools || schools.length === 0) return null;
  return (
    <section id="schools" className="border-b border-border/60 bg-parchment/60 py-16 md:py-20">
      <div className="container-page">
        <p className="text-xs uppercase tracking-[0.3em] text-secondary">Schools</p>
        <h2 className="mt-2 font-serif text-3xl text-primary sm:text-4xl md:text-5xl">Schools already on Brandbridge</h2>
        <span className="my-6 block gold-rule" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {schools.map((s: any) => (
            <a
              key={s.id}
              href={schoolPublicUrl(s.subdomain || s.slug)}
              className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-sm border border-border bg-card p-4 hover:border-accent"
            >
              {s.logo_url ? (
                <img src={s.logo_url} alt={s.name} className="h-10 w-10 shrink-0 rounded-sm object-contain" loading="lazy" />
              ) : (
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-primary font-serif text-accent">{(s.short_name || s.name || "S").slice(0, 1)}</span>
              )}
              <span className="min-w-0">
                <span className="block truncate font-serif text-lg text-primary">{s.name}</span>
                <span className="block truncate text-xs uppercase tracking-widest text-muted-foreground">{[s.city, s.country].filter(Boolean).join(", ") || "Visit website"}</span>
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function ContactSection({ settings, onBookDemo }: { settings: PlatformSettingsRow | null; onBookDemo: () => void }) {
  const email = settings?.contact_email || "hello@brandbridgeweb.site";
  const phone = settings?.support_phone || null;
  const whatsapp = settings?.whatsapp_number || phone;
  const wa = waLink(whatsapp, "Hello Brandbridge, I would like to know more about your school platform.");
  const address = settings?.office_address || null;
  const hours = settings?.business_hours || "Monday – Friday, 08:00 – 17:00";

  return (
    <section id="contact" className="border-t border-border/60 bg-card py-16 md:py-20">
      <div className="container-page grid gap-8 lg:grid-cols-2">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.3em] text-secondary">Contact</p>
          <h2 className="mt-2 font-serif text-3xl text-primary sm:text-4xl">Talk to the Brandbridge team</h2>
          <span className="my-6 block gold-rule" />
          <ul className="space-y-4 text-sm text-foreground/80">
            {wa && (
              <li className="flex gap-3"><MessageCircle className="h-5 w-5 shrink-0 text-accent" /><span className="min-w-0 break-words">WhatsApp: {whatsapp}</span></li>
            )}
            {phone && <li className="flex gap-3"><Phone className="h-5 w-5 shrink-0 text-accent" /><span className="min-w-0 break-words">Phone: {phone}</span></li>}
            <li className="flex gap-3"><Mail className="h-5 w-5 shrink-0 text-accent" /><span className="min-w-0 break-all">{email}</span></li>
            {address && <li className="flex gap-3"><MapPin className="h-5 w-5 shrink-0 text-accent" /><span className="min-w-0 break-words">{address}</span></li>}
            <li className="flex gap-3"><Clock className="h-5 w-5 shrink-0 text-accent" /><span className="min-w-0 break-words">{hours}</span></li>
          </ul>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-sm bg-accent px-5 py-2 text-xs font-medium uppercase tracking-[0.18em] text-accent-foreground">
                <MessageCircle className="h-4 w-4" /> WhatsApp us
              </a>
            )}
            {phone && (
              <a href={`tel:${phone}`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border border-primary/30 px-5 py-2 text-xs font-medium uppercase tracking-[0.18em] text-primary hover:bg-primary hover:text-primary-foreground">
                <Phone className="h-4 w-4" /> Call now
              </a>
            )}
            <a href={`mailto:${email}`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border border-primary/30 px-5 py-2 text-xs font-medium uppercase tracking-[0.18em] text-primary hover:bg-primary hover:text-primary-foreground">
              <Mail className="h-4 w-4" /> Email us
            </a>
          </div>
        </div>

        <div className="rounded-sm border border-border bg-parchment/40 p-6">
          <h3 className="font-serif text-2xl text-primary">Send us a message</h3>
          <p className="mt-2 text-sm text-foreground/75">
            Tell us about your school and we will get back to you — usually within one business day.
          </p>
          <button
            type="button"
            onClick={onBookDemo}
            className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-sm bg-primary px-5 py-3 text-xs font-medium uppercase tracking-[0.18em] text-primary-foreground"
          >
            Open contact form <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

function PlatformFooter({ settings, onBookDemo }: { settings: PlatformSettingsRow | null; onBookDemo: () => void }) {
  const email = settings?.contact_email || "hello@brandbridgeweb.site";
  return (
    <footer className="border-t border-border/60 bg-primary py-12 text-primary-foreground">
      <div className="container-page grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div className="min-w-0">
          <p className="font-serif text-2xl">Brandbridge</p>
          <p className="mt-2 text-sm text-primary-foreground/75">
            One platform. Every school. Websites, portals and management for schools worldwide.
          </p>
        </div>
        <div>
          <p className="mb-3 font-serif text-lg text-accent">Platform</p>
          <ul className="space-y-2 text-sm">
            <li><a href="#about" className="text-primary-foreground/80 hover:text-accent">About Brandbridge</a></li>
            <li><a href="#features" className="text-primary-foreground/80 hover:text-accent">Features</a></li>
            <li><a href="#pricing" className="text-primary-foreground/80 hover:text-accent">Pricing</a></li>
            <li><a href="#solutions" className="text-primary-foreground/80 hover:text-accent">Solutions</a></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 font-serif text-lg text-accent">Support</p>
          <ul className="space-y-2 text-sm">
            <li><Link to="/faqs" className="text-primary-foreground/80 hover:text-accent">FAQ</Link></li>
            <li><a href="#contact" className="text-primary-foreground/80 hover:text-accent">Contact</a></li>
            <li><Link to="/privacy" className="text-primary-foreground/80 hover:text-accent">Privacy Policy</Link></li>
            <li><Link to="/terms" className="text-primary-foreground/80 hover:text-accent">Terms of Service</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 font-serif text-lg text-accent">Get started</p>
          <button type="button" onClick={onBookDemo} className="inline-flex min-h-11 w-full items-center justify-center rounded-sm bg-accent px-4 py-2 text-xs font-medium uppercase tracking-[0.18em] text-accent-foreground">
            Book a demo
          </button>
          <a href={`mailto:${email}`} className="mt-3 block break-all text-sm text-primary-foreground/80 hover:text-accent">{email}</a>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {settings?.facebook_url && <a href={settings.facebook_url} aria-label="Facebook" target="_blank" rel="noreferrer" className="text-primary-foreground/70 hover:text-accent"><Facebook className="h-5 w-5" /></a>}
            {settings?.linkedin_url && <a href={settings.linkedin_url} aria-label="LinkedIn" target="_blank" rel="noreferrer" className="text-primary-foreground/70 hover:text-accent"><Linkedin className="h-5 w-5" /></a>}
            {settings?.instagram_url && <a href={settings.instagram_url} aria-label="Instagram" target="_blank" rel="noreferrer" className="text-primary-foreground/70 hover:text-accent"><Instagram className="h-5 w-5" /></a>}
            {settings?.tiktok_url && <a href={settings.tiktok_url} aria-label="X" target="_blank" rel="noreferrer" className="text-primary-foreground/70 hover:text-accent"><XLogo /></a>}
            {settings?.youtube_url && <a href={settings.youtube_url} aria-label="YouTube" target="_blank" rel="noreferrer" className="text-primary-foreground/70 hover:text-accent"><Youtube className="h-5 w-5" /></a>}
          </div>
        </div>
      </div>
      <div className="container-page mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-primary-foreground/20 pt-6 text-xs text-primary-foreground/60">
        <p>{settings?.footer_text || `© ${new Date().getFullYear()} Brandbridge. All rights reserved.`}</p>
        <Link to="/auth" className="hover:text-accent">Sign in</Link>
      </div>
    </footer>
  );
}

function XLogo() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden>
      <path d="M18.244 2H21.5l-7.5 8.57L22.5 22h-6.8l-4.77-6.23L5.4 22H2.14l8.02-9.17L1.5 2h6.96l4.31 5.7L18.244 2Zm-1.19 18h1.86L7.03 3.9H5.03L17.054 20Z" />
    </svg>
  );
}

function SlideshowBackground({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (slides.length < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), 6500);
    return () => window.clearInterval(id);
  }, [slides.length]);
  if (slides.length === 0) return null;
  return (
    <div className="absolute inset-0 -z-10">
      {slides.map((s, i) => (
        <img
          key={s.src + i}
          src={s.src}
          alt={s.caption ?? ""}
          loading="lazy"
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[1600ms] ease-out ${
            i === index ? "opacity-40" : "opacity-0"
          }`}
          aria-hidden
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-b from-primary/70 via-primary/60 to-primary/90" />
    </div>
  );
}

function PlatformHeader({ logoUrl, onBookDemo }: { logoUrl?: string | null; onBookDemo: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/95 backdrop-blur">
      <div className="container-page grid h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <a href="#home" className="flex min-w-0 items-center gap-2">
          {logoUrl ? (
            <img src={logoUrl} alt="Brandbridge" className="h-9 w-9 shrink-0 rounded-sm object-contain" />
          ) : (
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-sm bg-primary font-serif text-lg text-accent">B</div>
          )}
          <span className="truncate font-serif text-lg text-primary sm:text-xl">Brandbridge</span>
        </a>
        <nav className="flex min-w-0 items-center justify-end gap-2">
          <div className="hidden items-center gap-4 xl:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="whitespace-nowrap text-xs uppercase tracking-[0.16em] text-foreground/70 hover:text-primary">
                {n.label}
              </a>
            ))}
          </div>
          <SchoolSwitcher className="hidden 2xl:block" />
          <button
            type="button"
            onClick={onBookDemo}
            className="hidden min-h-11 shrink-0 items-center justify-center rounded-sm bg-accent px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-accent-foreground sm:inline-flex"
          >
            Book demo
          </button>
          <Link to="/auth" className="hidden min-h-11 shrink-0 items-center justify-center rounded-sm border border-primary/30 px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-primary hover:bg-primary hover:text-primary-foreground sm:inline-flex">
            Sign in
          </Link>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-sm border border-border text-primary xl:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </nav>
      </div>

      {open && (
        <div className="border-t border-border/60 bg-background xl:hidden">
          <div className="container-page grid gap-1 py-3">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className="rounded-sm px-2 py-3 text-sm uppercase tracking-[0.14em] text-foreground/80 hover:bg-muted"
              >
                {n.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => { setOpen(false); onBookDemo(); }}
              className="mt-2 inline-flex min-h-11 items-center justify-center rounded-sm bg-accent px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-accent-foreground"
            >
              Book demo
            </button>
            <Link to="/auth" onClick={() => setOpen(false)} className="inline-flex min-h-11 items-center justify-center rounded-sm border border-primary/30 px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-primary">
              Sign in
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
