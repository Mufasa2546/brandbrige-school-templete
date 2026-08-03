import { createFileRoute, Link } from "@tanstack/react-router";
import { GraduationCap, Users, BookOpen, Briefcase, ClipboardCheck, Award, Shield, ArrowRight } from "lucide-react";
import { SiteShell } from "@/components/site/SiteShell";
import { useSchool } from "@/lib/school-hook";

export const Route = createFileRoute("/portals")({
  head: () => ({
    meta: [
      { title: "Portals — Sign in" },
      { name: "description", content: "Sign in to the Student, Parent, Teacher, Staff, Admissions, Alumni, or Administrator portal." },
      { property: "og:title", content: "Portals — Sign in" },
      { property: "og:description", content: "Secure sign-in for students, parents, teachers, staff, admissions, alumni and administrators." },
    ],
  }),
  component: PortalsHub,
});

const PORTALS = [
  { icon: GraduationCap, title: "Student Portal", desc: "Timetable, homework, results, attendance and fees.", role: "student" },
  { icon: Users, title: "Parent Portal", desc: "Track your children's progress, attendance and fees.", role: "parent" },
  { icon: BookOpen, title: "Teacher Portal", desc: "Classes, attendance, marks and homework management.", role: "teacher" },
  { icon: Briefcase, title: "Staff Portal", desc: "HR documents, leave, payroll and internal notices.", role: "staff" },
  { icon: ClipboardCheck, title: "Admissions Portal", desc: "Apply online, upload documents and track your application.", role: "admissions" },
  { icon: Award, title: "Alumni Portal", desc: "Alumni directory, events, giving and career network.", role: "alumni" },
  { icon: Shield, title: "Administrator Portal", desc: "School operations, users, finance and website content.", role: "admin" },
] as const;

function PortalsHub() {
  const s = useSchool();
  return (
    <SiteShell>
      <section className="container-page py-16 md:py-24">
        <div className="max-w-2xl">
          <p className="text-xs uppercase tracking-[0.3em] text-secondary">{s.short_name ?? s.name}</p>
          <h1 className="mt-3 font-serif text-4xl text-primary md:text-5xl">Portals</h1>
          <span className="my-5 block gold-rule" />
          <p className="text-lg text-foreground/80">
            Sign in to your role-specific dashboard. Access is protected — you'll be routed to the correct portal after signing in.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PORTALS.map((p) => (
            <Link
              key={p.role}
              to="/auth"
              search={{ redirect: undefined }}
              className="group crest-frame block rounded-sm border border-border bg-card p-7 transition-all hover:-translate-y-1 hover:shadow-lg"
            >
              <p.icon className="h-9 w-9 text-accent" />
              <p className="mt-5 font-serif text-2xl text-primary">{p.title}</p>
              <span className="my-3 block h-px w-10 bg-accent/60" />
              <p className="text-sm leading-relaxed text-foreground/75">{p.desc}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.2em] text-secondary group-hover:text-primary">
                Sign in <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-14 rounded-sm border border-border bg-parchment/60 p-8">
          <p className="font-serif text-xl text-primary">New here?</p>
          <p className="mt-2 max-w-2xl text-sm text-foreground/75">
            Prospective families can start an application through the Admissions office. Existing families and staff use their school-issued account to sign in.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/admissions" className="rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
              Apply for admission
            </Link>
            <Link to="/contact" className="rounded-sm border border-input bg-background px-5 py-2.5 text-sm font-medium hover:bg-muted">
              Contact the school
            </Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
