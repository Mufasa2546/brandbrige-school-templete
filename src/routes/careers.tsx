import { createFileRoute, Link } from "@tanstack/react-router";
import { Briefcase, Mail } from "lucide-react";
import { SiteShell } from "@/components/site/SiteShell";
import { useSchool } from "@/lib/school-hook";

export const Route = createFileRoute("/careers")({
  head: () => ({
    meta: [
      { title: "Careers" },
      { name: "description", content: "Join our teaching and support staff — current vacancies and how to apply." },
      { property: "og:title", content: "Careers" },
      { property: "og:description", content: "Join our teaching and support staff — current vacancies and how to apply." },
    ],
  }),
  component: Careers,
});

function Careers() {
  const s = useSchool();
  return (
    <SiteShell>
      <section className="container-page py-16 md:py-24">
        <div className="max-w-3xl">
          <p className="text-xs uppercase tracking-[0.3em] text-secondary">Work with us</p>
          <h1 className="mt-3 font-serif text-4xl text-primary md:text-5xl">Careers at {s.short_name ?? s.name}</h1>
          <span className="my-5 block gold-rule" />
          <p className="text-lg text-foreground/80">
            We are always interested in hearing from talented educators and support staff who share our values. Current vacancies are listed below; speculative applications are welcome.
          </p>
        </div>

        <div className="mt-12 rounded-sm border border-border bg-card p-8 text-center">
          <Briefcase className="mx-auto h-10 w-10 text-accent" />
          <p className="mt-4 font-serif text-2xl text-primary">No open vacancies at the moment</p>
          <p className="mx-auto mt-2 max-w-xl text-sm text-foreground/70">
            Please check back soon, or send a speculative application with a covering letter and CV to our HR office.
          </p>
          {s.email && (
            <a href={`mailto:${s.email}?subject=Speculative%20application`} className="mt-5 inline-flex items-center gap-2 rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
              <Mail className="h-4 w-4" /> Email HR
            </a>
          )}
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            { t: "Safeguarding", d: "We are committed to safeguarding and promoting the welfare of children. All appointments are subject to background checks." },
            { t: "Professional growth", d: "Ongoing CPD, mentorship and opportunities to lead across departments and co-curricular life." },
            { t: "Community", d: "A collegial staff room, strong pastoral culture and a proud tradition of academic excellence." },
          ].map((b) => (
            <article key={b.t} className="rounded-sm border border-border bg-parchment/40 p-6">
              <p className="font-serif text-xl text-primary">{b.t}</p>
              <span className="my-3 block h-px w-8 bg-accent/60" />
              <p className="text-sm text-foreground/75">{b.d}</p>
            </article>
          ))}
        </div>

        <p className="mt-10 text-sm text-muted-foreground">
          Existing staff — sign in via the <Link to="/portals" className="text-secondary hover:text-primary">Staff Portal</Link>.
        </p>
      </section>
    </SiteShell>
  );
}
