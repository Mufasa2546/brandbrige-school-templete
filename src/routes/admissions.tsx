import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell, PageHero } from "@/components/site/SiteShell";
import { CheckCircle2 } from "lucide-react";
import { useSchool } from "@/lib/school-hook";

export const Route = createFileRoute("/admissions")({
  head: () => ({ meta: [{ title: "Admissions" }, { name: "description", content: "Apply for admission to our school." }] }),
  component: Admissions,
});

const STEPS = [
  { t: "Enquiry", d: "Contact our admissions office or submit an online enquiry form." },
  { t: "School Tour", d: "Visit the campus and meet with the admissions team." },
  { t: "Application", d: "Complete the application form with required documents." },
  { t: "Assessment", d: "Candidates sit an entrance assessment and interview." },
  { t: "Offer", d: "Successful applicants receive an offer of a place." },
  { t: "Enrolment", d: "Confirm acceptance and complete registration." },
];

function Admissions() {
  const s = useSchool();
  return (
    <SiteShell>
      <PageHero eyebrow="Admissions" title="Join our community" description="We welcome applications from families who share our commitment to excellence, integrity, and service." />
      <section className="container-page py-20">
        <h2 className="font-serif text-3xl text-primary">The admissions journey</h2>
        <span className="my-4 block gold-rule" />
        <ol className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.t} className="crest-frame rounded-sm bg-card p-6">
              <p className="text-xs uppercase tracking-widest text-accent">Step {i + 1}</p>
              <p className="mt-2 font-serif text-xl text-primary">{step.t}</p>
              <p className="mt-2 text-sm text-foreground/75">{step.d}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="bg-parchment/60 py-16">
        <div className="container-page grid gap-10 md:grid-cols-2">
          <div>
            <h2 className="font-serif text-3xl text-primary">Requirements</h2>
            <span className="my-4 block gold-rule" />
            <ul className="space-y-3 text-foreground/85">
              {["Completed application form","Copy of birth certificate","Two most recent school reports","Two passport photographs","Non-refundable application fee"].map((r) => (
                <li key={r} className="flex gap-3"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" />{r}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-sm border border-border bg-card p-8">
            <p className="text-xs uppercase tracking-widest text-secondary">Ready to apply?</p>
            <h3 className="mt-2 font-serif text-2xl text-primary">Speak with admissions</h3>
            <p className="mt-3 text-sm text-foreground/80">Our team is happy to walk you through every step.</p>
            <div className="mt-5 space-y-1 text-sm">
              {s.phone && <p>{s.phone}</p>}
              {s.email && <p>{s.email}</p>}
            </div>
            <Link to="/contact" className="mt-6 inline-flex rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground">Contact us</Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
