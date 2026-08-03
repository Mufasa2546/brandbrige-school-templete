import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpenCheck, CalendarDays, Coins, GraduationCap, Bell, FileDown, ClipboardList } from "lucide-react";
import { SiteShell, PageHero } from "@/components/site/SiteShell";

export const Route = createFileRoute("/parents")({
  component: ParentsPage,
  head: () => ({
    meta: [
      { title: "Parents Portal" },
      { name: "description", content: "Fees, results, attendance, homework and announcements — everything parents need in one place." },
      { property: "og:title", content: "Parents Portal" },
      { property: "og:description", content: "Fees, results, attendance, homework and announcements." },
      { property: "og:type", content: "website" },
    ],
  }),
});

const SECTIONS = [
  { icon: Coins, title: "Fees", desc: "Statements, invoices and secure online payments." },
  { icon: GraduationCap, title: "Results", desc: "Termly reports, exam results and progress trends." },
  { icon: ClipboardList, title: "Attendance", desc: "Live attendance, absence notes and lateness records." },
  { icon: BookOpenCheck, title: "Homework", desc: "Assignments, due dates and teacher feedback." },
  { icon: Bell, title: "Announcements", desc: "Class updates, school notices and priority alerts." },
  { icon: FileDown, title: "Downloads", desc: "Forms, calendars, policies and newsletters." },
  { icon: CalendarDays, title: "Calendar", desc: "Term dates, events, meetings and sports fixtures." },
];

function ParentsPage() {
  return (
    <SiteShell>
      <PageHero
        eyebrow="For families"
        title="Parents Portal"
        description="A single place for fees, results, attendance and school communication."
      />
      <section className="container-page py-16 md:py-24">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div className="grid gap-5 sm:grid-cols-2">
            {SECTIONS.map((s, i) => (
              <div
                key={s.title}
                className="hover-lift crest-frame rounded-sm bg-card p-6 animate-fade-up"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                <s.icon className="h-7 w-7 text-accent" />
                <p className="mt-4 font-serif text-xl text-primary">{s.title}</p>
                <p className="mt-1 text-sm text-foreground/70">{s.desc}</p>
              </div>
            ))}
          </div>
          <aside className="rounded-sm border border-border bg-parchment/60 p-8 animate-fade-up" style={{ animationDelay: "220ms" }}>
            <p className="text-xs uppercase tracking-[0.3em] text-secondary">Sign in</p>
            <h2 className="mt-2 font-serif text-3xl text-primary">Parent access</h2>
            <span className="my-4 block gold-rule" />
            <p className="text-sm text-foreground/80">
              Portal access will be provisioned shortly. In the meantime, contact the school office and we'll send your invitation to activate your parent account.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/auth"
                className="btn-shine inline-flex items-center gap-2 rounded-sm bg-primary px-5 py-2.5 text-xs font-medium uppercase tracking-[0.2em] text-primary-foreground"
              >
                Sign in
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-sm border border-input bg-background px-5 py-2.5 text-xs font-medium uppercase tracking-[0.2em] text-foreground"
              >
                Request access
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </SiteShell>
  );
}
