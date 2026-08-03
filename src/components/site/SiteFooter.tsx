import { Link } from "@tanstack/react-router";
import { Facebook, Instagram, Linkedin, Youtube, Mail, Phone, MapPin } from "lucide-react";
import { useSchoolOptional } from "@/lib/school-hook";

const COLS = [
  { title: "School", links: [
    { to: "/about", label: "About Us" },
    { to: "/leadership", label: "Leadership" },
    { to: "/staff", label: "Staff" },
    { to: "/careers", label: "Careers" },
  ]},
  { title: "Academics", links: [
    { to: "/academics", label: "Programmes" },
    { to: "/student-life", label: "Student Life" },
    { to: "/events", label: "Calendar & Events" },
    { to: "/downloads", label: "Downloads" },
  ]},
  { title: "Community", links: [
    { to: "/news", label: "News" },
    { to: "/gallery", label: "Gallery" },
    { to: "/parents", label: "Parents" },
    { to: "/alumni", label: "Alumni" },
  ]},
  { title: "Support", links: [
    { to: "/admissions", label: "Admissions" },
    { to: "/portals", label: "Portals" },
    { to: "/contact", label: "Contact" },
    { to: "/faqs", label: "FAQs" },
    { to: "/privacy", label: "Privacy" },
    { to: "/terms", label: "Terms" },
  ]},
] as const;

export function SiteFooter() {
  const s = useSchoolOptional();
  if (!s) {
    return (
      <footer className="mt-24 bg-primary text-primary-foreground">
        <div className="container-page py-14">
          <div className="grid gap-8 md:grid-cols-3">
            <div>
              <p className="font-serif text-2xl">Brandbridge</p>
              <p className="mt-1 text-xs uppercase tracking-[0.25em] text-primary-foreground/70">
                School Website Platform
              </p>
              <p className="mt-4 text-sm text-primary-foreground/80">
                One platform. Every school. Beautiful websites and a complete school management system for schools worldwide.
              </p>
            </div>
            <div>
              <p className="mb-4 font-serif text-lg text-accent">Platform</p>
              <ul className="space-y-2 text-sm">
                <li><a href="/#services" className="text-primary-foreground/80 hover:text-accent">Services</a></li>
                <li><a href="/#pricing" className="text-primary-foreground/80 hover:text-accent">Pricing</a></li>
                <li><a href="/#schools" className="text-primary-foreground/80 hover:text-accent">Schools</a></li>
                <li><a href="/#contact" className="text-primary-foreground/80 hover:text-accent">Contact</a></li>
              </ul>
            </div>
            <div>
              <p className="mb-4 font-serif text-lg text-accent">Account</p>
              <ul className="space-y-2 text-sm">
                <li><Link to="/auth" className="text-primary-foreground/80 hover:text-accent">Sign in</Link></li>
                <li><a href="mailto:hello@brandbridgeweb.site" className="text-primary-foreground/80 hover:text-accent">hello@brandbridgeweb.site</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 border-t border-primary-foreground/20 pt-6 text-xs text-primary-foreground/60">
            © {new Date().getFullYear()} Brandbridge. All rights reserved.
          </div>
        </div>
      </footer>
    );
  }
  return (
    <footer className="mt-24 bg-primary text-primary-foreground">
      <div className="container-page py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <p className="font-serif text-2xl">{s.name}</p>
            {s.motto && <p className="mt-1 text-xs uppercase tracking-[0.25em] text-primary-foreground/70">{s.motto}</p>}
            <p className="mt-4 text-sm text-primary-foreground/80">{s.mission?.slice(0, 200)}</p>
            <div className="mt-6 space-y-2 text-sm text-primary-foreground/80">
              {s.address && (<p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />{s.address}</p>)}
              {s.phone && (<p className="flex items-center gap-2"><Phone className="h-4 w-4 shrink-0 text-accent" />{s.phone}</p>)}
              {s.email && (<p className="flex items-center gap-2"><Mail className="h-4 w-4 shrink-0 text-accent" />{s.email}</p>)}
            </div>
          </div>
          {COLS.map((c) => (
            <div key={c.title}>
              <p className="mb-4 font-serif text-lg text-accent">{c.title}</p>
              <ul className="space-y-2 text-sm">
                {c.links.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="text-primary-foreground/80 transition-colors hover:text-accent">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-primary-foreground/20 pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-primary-foreground/60">
            © {new Date().getFullYear()} {s.name}. All rights reserved. Powered by{" "}
            <span className="text-accent">Brandbridge</span>.
          </p>
          <div className="flex gap-3">
            {s.facebook_url && <a href={s.facebook_url} aria-label="Facebook" className="text-primary-foreground/70 hover:text-accent"><Facebook className="h-5 w-5" /></a>}
            {s.instagram_url && <a href={s.instagram_url} aria-label="Instagram" className="text-primary-foreground/70 hover:text-accent"><Instagram className="h-5 w-5" /></a>}
            {s.linkedin_url && <a href={s.linkedin_url} aria-label="LinkedIn" className="text-primary-foreground/70 hover:text-accent"><Linkedin className="h-5 w-5" /></a>}
            {s.youtube_url && <a href={s.youtube_url} aria-label="YouTube" className="text-primary-foreground/70 hover:text-accent"><Youtube className="h-5 w-5" /></a>}
          </div>
        </div>
      </div>
    </footer>
  );
}
