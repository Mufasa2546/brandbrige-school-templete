import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles, Heart, Users2, CalendarDays } from "lucide-react";
import { SiteShell, PageHero } from "@/components/site/SiteShell";
import { useSchool } from "@/lib/school-hook";

export const Route = createFileRoute("/alumni")({
  component: AlumniPage,
  head: () => ({
    meta: [
      { title: "Alumni" },
      { name: "description", content: "Success stories, reunions, and ways to stay involved with our school community." },
      { property: "og:title", content: "Alumni" },
      { property: "og:description", content: "Success stories, reunions and ways to give back." },
      { property: "og:type", content: "website" },
    ],
  }),
});

const STORIES = [
  { name: "Dr. Nyasha Chidembo", role: "Oxford '15 · Cardiothoracic Surgeon", quote: "The habits of scholarship I learned here have carried me through medical school and beyond." },
  { name: "Tafara Moyo", role: "Founder, Rift Energy", quote: "Debate club and the science olympiad taught me to argue with evidence — the two skills every founder needs." },
  { name: "Emma Sithole", role: "Concert Violinist", quote: "The music department gave me every hour of practice and every stage I needed." },
];

function AlumniPage() {
  const s = useSchool();
  return (
    <SiteShell>
      <PageHero
        eyebrow="Old scholars"
        title="Alumni"
        description={`Once a ${s.short_name ?? "member of our school"}, always a member of the family.`}
      />

      <section className="container-page py-16 md:py-24">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Sparkles, title: "Success stories", desc: "Journeys from our classrooms to the world." },
            { icon: Users2, title: "Register", desc: "Update your details and stay in touch." },
            { icon: CalendarDays, title: "Reunions", desc: "Year-group gatherings and homecoming days." },
            { icon: Heart, title: "Give back", desc: "Bursaries, mentorship and capital projects." },
          ].map((i, idx) => (
            <div
              key={i.title}
              className="hover-lift crest-frame rounded-sm bg-card p-6 animate-fade-up"
              style={{ animationDelay: `${idx * 60}ms` }}
            >
              <i.icon className="h-7 w-7 text-accent" />
              <p className="mt-4 font-serif text-xl text-primary">{i.title}</p>
              <p className="mt-1 text-sm text-foreground/70">{i.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-parchment/60 py-20">
        <div className="container-page">
          <p className="text-xs uppercase tracking-[0.3em] text-secondary">In their own words</p>
          <h2 className="mt-2 font-serif text-4xl text-primary">Old scholars, present-day leaders</h2>
          <span className="my-5 block gold-rule" />
          <div className="grid gap-6 md:grid-cols-3">
            {STORIES.map((t, i) => (
              <figure
                key={t.name}
                className="crest-frame rounded-sm bg-card p-8 animate-fade-up"
                style={{ animationDelay: `${i * 80}ms` }}
              >
                <blockquote className="font-serif text-lg leading-snug text-foreground/85">"{t.quote}"</blockquote>
                <figcaption className="mt-6">
                  <p className="font-medium text-primary">{t.name}</p>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">{t.role}</p>
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/contact" className="btn-shine inline-flex items-center gap-2 rounded-sm bg-primary px-6 py-3 text-sm font-medium text-primary-foreground">
              Register with the alumni office
            </Link>
            <Link to="/contact" className="inline-flex items-center gap-2 rounded-sm border border-input bg-background px-6 py-3 text-sm font-medium text-foreground">
              Make a donation
            </Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
