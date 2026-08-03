import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Calendar, GraduationCap, Trophy, Users, BookOpen, Sparkles, LogIn, CreditCard, Download, MapPin as MapPinIcon, ClipboardList } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteShell } from "@/components/site/SiteShell";
import { Hero } from "@/components/site/Hero";
import { Stats } from "@/components/site/Stats";
import { useSchool, useTenant } from "@/lib/school-hook";
import { ValidatedImage } from "@/components/site/ValidatedImage";
import { PlatformLanding, platformSettingsQuery } from "@/components/platform/PlatformLanding";

const homeDataQuery = (schoolId: string) =>
  queryOptions({
    queryKey: ["home", schoolId],
    queryFn: async () => {
      const [news, events, testimonials, gallery] = await Promise.all([
        supabase.from("news").select("id,slug,title,excerpt,cover_image_url,published_at").eq("school_id", schoolId).eq("published", true).order("published_at", { ascending: false }).limit(3),
        supabase.from("events").select("id,title,description,starts_at,location").eq("school_id", schoolId).eq("published", true).gte("starts_at", new Date().toISOString()).order("starts_at").limit(4),
        supabase.from("testimonials").select("*").eq("school_id", schoolId).order("sort_order").limit(3),
        supabase.from("gallery_images").select("id,image_url,caption").eq("school_id", schoolId).order("sort_order").limit(6),
      ]);
      return { news: news.data ?? [], events: events.data ?? [], testimonials: testimonials.data ?? [], gallery: gallery.data ?? [] };
    },
  });

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(platformSettingsQuery);
  },
  component: Home,
});

function Home() {
  const { platform } = useTenant();
  if (platform) return <PlatformLanding />;
  return <TenantHome />;
}

function TenantHome() {
  const school = useSchool();
  const { data } = useSuspenseQuery(homeDataQuery(school.id));
  return (
    <SiteShell>
      <Hero />
      <Stats />
      <PrincipalWelcome />
      <QuickAccess />
      <QuickLinks />
      <Programmes />
      <StudentLife />
      <NewsRow news={data.news} />
      <EventsRow events={data.events} />
      <Achievements />
      <TestimonialsRow testimonials={data.testimonials} />
      <GalleryPreview gallery={data.gallery} />
      <ContactCta />
    </SiteShell>
  );
}

function QuickAccess() {
  const items = [
    { to: "/portals", icon: LogIn, label: "Student Portal" },
    { to: "/portals", icon: LogIn, label: "Parent Portal" },
    { to: "/portals", icon: LogIn, label: "Teacher Portal" },
    { to: "/portals", icon: LogIn, label: "Staff Portal" },
    { to: "/portals", icon: ClipboardList, label: "Admissions Portal" },
    { to: "/portals", icon: LogIn, label: "Alumni Portal" },
    { to: "/portals", icon: LogIn, label: "Administrator" },
    { to: "/admissions", icon: CreditCard, label: "Pay Fees" },
    { to: "/admissions", icon: GraduationCap, label: "Apply Now" },
    { to: "/contact", icon: MapPinIcon, label: "Book a Tour" },
    { to: "/events", icon: Calendar, label: "School Calendar" },
    { to: "/downloads", icon: Download, label: "Downloads" },
  ] as const;
  return (
    <section className="border-y border-border/60 bg-primary/[0.03] py-14">
      <div className="container-page">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-secondary">Quick access</p>
            <h2 className="mt-2 font-serif text-3xl text-primary md:text-4xl">Everything you need, in one place</h2>
          </div>
          <Link to="/portals" className="hidden text-sm font-medium text-secondary hover:text-primary sm:inline">All portals →</Link>
        </div>
        <span className="my-5 block gold-rule" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {items.map((i) => (
            <Link
              key={i.label}
              to={i.to}
              className="group flex flex-col items-center justify-center gap-2 rounded-sm border border-border bg-card px-4 py-5 text-center transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-md"
            >
              <i.icon className="h-5 w-5 text-accent transition-transform group-hover:scale-110" />
              <span className="text-xs font-medium uppercase tracking-[0.14em] text-foreground/80 group-hover:text-primary">{i.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}


function PrincipalWelcome() {
  const s = useSchool();
  if (!s.principal_message) return null;
  return (
    <section className="border-b border-border/60 bg-parchment/60">
      <div className="container-page grid gap-10 py-20 md:grid-cols-[2fr_3fr] md:items-center">
        <div className="crest-frame aspect-[3/4] max-w-sm overflow-hidden rounded-sm bg-muted">
          {s.principal_photo_url ? (
            <ValidatedImage src={s.principal_photo_url} role="staff" alt={s.principal_name ?? ""} className="h-full w-full" />
          ) : (
            <ValidatedImage src={null} role="staff" alt={s.principal_name ?? "Principal"} className="h-full w-full" />
          )}
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-secondary">A message from our Principal</p>
          <h2 className="mt-3 font-serif text-4xl text-primary md:text-5xl">{s.principal_name}</h2>
          <span className="my-5 block gold-rule" />
          <p className="text-lg leading-relaxed text-foreground/85">{s.principal_message}</p>
          <Link to="/leadership" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-secondary hover:text-primary">
            Meet the leadership <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function QuickLinks() {
  const items = [
    { to: "/admissions", icon: GraduationCap, title: "Admissions", desc: "Apply for the coming term." },
    { to: "/events", icon: Calendar, title: "Calendar", desc: "Term dates and key events." },
    { to: "/downloads", icon: BookOpen, title: "Downloads", desc: "Forms, prospectus, results." },
    { to: "/contact", icon: Users, title: "Contact", desc: "Talk to the admissions office." },
  ] as const;
  return (
    <section className="container-page py-16">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((i) => (
          <Link key={i.to} to={i.to} className="group crest-frame block rounded-sm bg-card p-6 transition-all hover:-translate-y-1 hover:shadow-lg">
            <i.icon className="h-8 w-8 text-accent" />
            <p className="mt-4 font-serif text-xl text-primary">{i.title}</p>
            <p className="mt-1 text-sm text-muted-foreground">{i.desc}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Programmes() {
  return (
    <section className="bg-parchment/60 py-20">
      <div className="container-page">
        <p className="text-xs uppercase tracking-[0.3em] text-secondary">Academic programmes</p>
        <h2 className="mt-3 max-w-2xl font-serif text-4xl text-primary md:text-5xl">A rigorous education, thoughtfully delivered</h2>
        <span className="mt-4 block gold-rule" />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            { title: "Lower School", desc: "Foundations in literacy, numeracy, and character for Forms 1–2." },
            { title: "Middle School", desc: "Broadening horizons through ZIMSEC O-Level preparation." },
            { title: "Sixth Form", desc: "A-Level pathways into leading universities and careers." },
          ].map((p) => (
            <article key={p.title} className="rounded-sm border border-border bg-card p-8">
              <p className="font-serif text-2xl text-primary">{p.title}</p>
              <span className="my-4 block gold-rule" />
              <p className="text-sm leading-relaxed text-foreground/80">{p.desc}</p>
              <Link to="/academics" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-secondary">
                Read more <ArrowRight className="h-4 w-4" />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function StudentLife() {
  return (
    <section className="container-page py-20">
      <div className="grid items-center gap-10 md:grid-cols-2">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-secondary">Life beyond the classroom</p>
          <h2 className="mt-3 font-serif text-4xl text-primary md:text-5xl">Sport, service, and stagecraft</h2>
          <span className="my-4 block gold-rule" />
          <p className="text-lg text-foreground/80">Music, drama, athletics, debate, community service — students discover who they are in the pursuits that shape them.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/student-life" className="rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground">Sports</Link>
            <Link to="/student-life" className="rounded-sm border border-input bg-background px-5 py-2.5 text-sm font-medium">Clubs & Societies</Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {["school-life","sports","clubs","laboratories"].map((k, i) => (
            <div key={k} className="crest-frame aspect-[4/5] overflow-hidden rounded-sm" style={{ transform: `translateY(${i%2===0?"0":"1.5rem"})` }}>
              <ValidatedImage src={null} role={k as any} alt="Student life" className="h-full w-full transition-transform hover:scale-105" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function NewsRow({ news }: { news: { id: string; slug: string; title: string; excerpt: string | null; cover_image_url: string | null; published_at: string | null }[] }) {
  return (
    <section className="border-y border-border/60 bg-card py-20">
      <div className="container-page">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-secondary">Latest news</p>
            <h2 className="mt-2 font-serif text-4xl text-primary">From the school</h2>
          </div>
          <Link to="/news" className="text-sm font-medium text-secondary hover:text-primary">All news →</Link>
        </div>
        <span className="my-6 block gold-rule" />
        {news.length === 0 ? (
          <p className="text-muted-foreground">Fresh stories are on the way.</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {news.map((n) => (
              <Link key={n.id} to="/news/$slug" params={{ slug: n.slug }} className="group block">
                <div className="crest-frame aspect-[4/3] overflow-hidden rounded-sm bg-muted">
                  <ValidatedImage src={n.cover_image_url} role="news" alt={n.title} className="h-full w-full transition-transform group-hover:scale-105" />
                </div>
                {n.published_at && <p className="mt-4 text-xs uppercase tracking-[0.2em] text-muted-foreground">{new Date(n.published_at).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}</p>}
                <p className="mt-2 font-serif text-xl text-primary group-hover:text-secondary">{n.title}</p>
                {n.excerpt && <p className="mt-2 text-sm text-foreground/70">{n.excerpt}</p>}
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function EventsRow({ events }: { events: { id: string; title: string; description: string | null; starts_at: string; location: string | null }[] }) {
  return (
    <section className="container-page py-20">
      <p className="text-xs uppercase tracking-[0.3em] text-secondary">Upcoming events</p>
      <h2 className="mt-2 font-serif text-4xl text-primary">Mark your calendar</h2>
      <span className="my-6 block gold-rule" />
      {events.length === 0 ? (
        <p className="text-muted-foreground">No upcoming events scheduled.</p>
      ) : (
        <ul className="divide-y divide-border rounded-sm border border-border bg-card">
          {events.map((e) => {
            const d = new Date(e.starts_at);
            return (
              <li key={e.id} className="flex items-start gap-6 p-6">
                <div className="grid h-16 w-16 shrink-0 place-items-center rounded-sm bg-primary text-primary-foreground">
                  <div className="text-center">
                    <p className="text-xs uppercase tracking-widest text-accent">{d.toLocaleString(undefined, { month: "short" })}</p>
                    <p className="font-serif text-2xl leading-none">{d.getDate()}</p>
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-serif text-xl text-primary">{e.title}</p>
                  <p className="mt-1 text-xs uppercase tracking-widest text-muted-foreground">
                    {d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}{e.location ? ` · ${e.location}` : ""}
                  </p>
                  {e.description && <p className="mt-2 text-sm text-foreground/75">{e.description}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Achievements() {
  const stats = [
    { k: "62", l: "Years of tradition" },
    { k: "98%", l: "University acceptance" },
    { k: "40+", l: "Clubs & societies" },
    { k: "12", l: "Sports codes" },
  ];
  return (
    <section className="bg-primary py-20 text-primary-foreground">
      <div className="container-page">
        <p className="text-xs uppercase tracking-[0.3em] text-accent">Achievements</p>
        <h2 className="mt-2 font-serif text-4xl">Excellence, by the numbers</h2>
        <span className="my-6 block gold-rule" />
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.l}>
              <p className="font-serif text-6xl text-accent">{s.k}</p>
              <p className="mt-2 text-sm uppercase tracking-widest text-primary-foreground/70">{s.l}</p>
            </div>
          ))}
        </div>
        <div className="mt-10">
          <Link to="/about" className="inline-flex items-center gap-2 rounded-sm border border-accent px-5 py-2.5 text-sm font-medium text-accent hover:bg-accent hover:text-accent-foreground">
            <Trophy className="h-4 w-4" /> Explore our record
          </Link>
        </div>
      </div>
    </section>
  );
}

function TestimonialsRow({ testimonials }: { testimonials: { id: string; author: string; role: string | null; quote: string; photo_url: string | null }[] }) {
  if (testimonials.length === 0) return null;
  return (
    <section className="container-page py-20">
      <p className="text-xs uppercase tracking-[0.3em] text-secondary">Voices of our community</p>
      <h2 className="mt-2 font-serif text-4xl text-primary">In their own words</h2>
      <span className="my-6 block gold-rule" />
      <div className="grid gap-6 md:grid-cols-3">
        {testimonials.map((t) => (
          <figure key={t.id} className="crest-frame rounded-sm bg-card p-8">
            <Sparkles className="h-6 w-6 text-accent" />
            <blockquote className="mt-4 font-serif text-lg leading-snug text-foreground/85">"{t.quote}"</blockquote>
            <figcaption className="mt-6">
              <p className="font-medium text-primary">{t.author}</p>
              {t.role && <p className="text-xs uppercase tracking-widest text-muted-foreground">{t.role}</p>}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

function GalleryPreview({ gallery }: { gallery: { id: string; image_url: string; caption: string | null }[] }) {
  if (gallery.length === 0) return null;
  return (
    <section className="bg-parchment/60 py-20">
      <div className="container-page">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-secondary">Life in pictures</p>
            <h2 className="mt-2 font-serif text-4xl text-primary">Gallery</h2>
          </div>
          <Link to="/gallery" className="text-sm font-medium text-secondary">View all →</Link>
        </div>
        <span className="my-6 block gold-rule" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {gallery.map((g, i) => (
            <div key={g.id} className={`crest-frame overflow-hidden rounded-sm ${i%5===0?"row-span-2 aspect-[3/4]":"aspect-square"}`}>
              <ValidatedImage src={g.image_url} role="gallery" alt={g.caption ?? ""} className="h-full w-full" loading="lazy" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ContactCta() {
  const s = useSchool();
  return (
    <section className="border-t border-border/60 bg-card py-20">
      <div className="container-page grid gap-10 md:grid-cols-2">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-secondary">Visit us</p>
          <h2 className="mt-2 font-serif text-4xl text-primary">Come see the school</h2>
          <span className="my-4 block gold-rule" />
          <p className="text-lg text-foreground/80">Book a tour with our admissions office — we'd love to show you around.</p>
          <div className="mt-6 space-y-2 text-sm text-foreground/85">
            {s.address && <p>{s.address}</p>}
            {s.phone && <p>{s.phone}</p>}
            {s.email && <p>{s.email}</p>}
            {s.opening_hours && <p className="text-muted-foreground">{s.opening_hours}</p>}
          </div>
          <Link to="/contact" className="mt-6 inline-flex rounded-sm bg-primary px-6 py-3 text-sm font-medium text-primary-foreground">Contact admissions</Link>
        </div>
        <div className="crest-frame aspect-[4/3] overflow-hidden rounded-sm">
          <ValidatedImage src={s.login_bg_url} role="contact" alt="School campus" className="h-full w-full" />
        </div>
      </div>
    </section>
  );
}
