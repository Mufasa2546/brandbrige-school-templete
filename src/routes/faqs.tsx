import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { SiteShell } from "@/components/site/SiteShell";
import { useSchool } from "@/lib/school-hook";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/faqs")({
  head: () => ({
    meta: [
      { title: "Frequently Asked Questions" },
      { name: "description", content: "Answers to common questions from prospective and current families." },
      { property: "og:title", content: "Frequently Asked Questions" },
      { property: "og:description", content: "Answers to common questions from prospective and current families." },
    ],
  }),
  component: FAQs,
});

const FAQ_GROUPS = [
  {
    title: "Admissions",
    items: [
      { q: "How do I apply?", a: "Start your application on the Admissions page. You can save progress, upload documents, and track the status of your application from the Admissions Portal." },
      { q: "When does the admissions cycle open?", a: "Applications for the next academic year typically open in the second term of the previous year. Contact the Admissions Office for exact dates." },
      { q: "Is there an entrance assessment?", a: "Yes — applicants sit an age-appropriate assessment and attend a family interview. Details are shared with each applicant." },
    ],
  },
  {
    title: "Fees & Payments",
    items: [
      { q: "How are fees structured?", a: "Fees are set annually per year group. A full schedule is published each year and available on request from the Bursary." },
      { q: "Can I pay online?", a: "Yes. Current families can view balances and pay via the Parent Portal once online payments are enabled by the school." },
      { q: "Are there scholarships or bursaries?", a: "A small number of academic scholarships and means-tested bursaries are offered each year. See the Admissions page for eligibility." },
    ],
  },
  {
    title: "Life at School",
    items: [
      { q: "What co-curricular activities are offered?", a: "Sports, music, drama, debate, community service and a wide range of clubs. Every student is expected to participate meaningfully outside the classroom." },
      { q: "What is the uniform policy?", a: "A full uniform list is issued at enrolment. Uniform is available from the school shop." },
      { q: "Do you offer transport?", a: "Bus routes cover major neighbourhoods. Routes and fees are confirmed each term." },
    ],
  },
  {
    title: "Portals & Accounts",
    items: [
      { q: "How do I access my portal?", a: <>Visit the <Link to="/portals" className="text-secondary hover:text-primary">Portals</Link> page and sign in with the account issued by the school.</> },
      { q: "I forgot my password.", a: "Use the password reset link on the sign-in page, or contact the school office to reset your account." },
      { q: "Who can I contact for technical help?", a: <>Email the school office or use the <Link to="/contact" className="text-secondary hover:text-primary">Contact</Link> page.</> },
    ],
  },
] as const;

function FAQs() {
  const s = useSchool();
  return (
    <SiteShell>
      <section className="container-page py-16 md:py-24">
        <div className="max-w-2xl">
          <p className="text-xs uppercase tracking-[0.3em] text-secondary">Help centre</p>
          <h1 className="mt-3 font-serif text-4xl text-primary md:text-5xl">Frequently Asked Questions</h1>
          <span className="my-5 block gold-rule" />
          <p className="text-lg text-foreground/80">
            Can't find the answer here? Reach out to the {s.short_name ?? s.name} office and we'll be glad to help.
          </p>
        </div>

        <div className="mt-12 space-y-12">
          {FAQ_GROUPS.map((g) => (
            <div key={g.title}>
              <p className="font-serif text-2xl text-primary">{g.title}</p>
              <span className="my-4 block gold-rule" />
              <div className="divide-y divide-border rounded-sm border border-border bg-card">
                {g.items.map((it, i) => (
                  <FAQItem key={i} q={it.q} a={it.a} />
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-14 rounded-sm border border-border bg-parchment/60 p-8">
          <p className="font-serif text-xl text-primary">Still have questions?</p>
          <p className="mt-2 text-sm text-foreground/75">Our office is happy to help.</p>
          <Link to="/contact" className="mt-4 inline-flex rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            Contact us
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}

function FAQItem({ q, a }: { q: string; a: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-muted/60"
        aria-expanded={open}
      >
        <span className="font-medium text-primary">{q}</span>
        <ChevronDown className={cn("h-4 w-4 text-secondary transition-transform", open && "rotate-180")} />
      </button>
      <div className={cn("grid overflow-hidden transition-all duration-300", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
        <div className="min-h-0 px-6 pb-5 text-sm leading-relaxed text-foreground/80">{a}</div>
      </div>
    </div>
  );
}
