import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site/SiteShell";
import { useSchool } from "@/lib/school-hook";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy" },
      { name: "description", content: "How we collect, use and protect personal information." },
      { property: "og:title", content: "Privacy Policy" },
      { property: "og:description", content: "How we collect, use and protect personal information." },
    ],
  }),
  component: Privacy,
});

function Privacy() {
  const s = useSchool();
  return (
    <SiteShell>
      <article className="container-page prose prose-neutral max-w-3xl py-16 md:py-24">
        <p className="text-xs uppercase tracking-[0.3em] text-secondary">Legal</p>
        <h1 className="mt-2 font-serif text-4xl text-primary md:text-5xl">Privacy Policy</h1>
        <span className="my-5 block gold-rule" />
        <p className="text-sm text-muted-foreground">Last updated: {new Date().toLocaleDateString(undefined, { year: "numeric", month: "long" })}</p>

        <h2 className="mt-8 font-serif text-2xl text-primary">1. Information we collect</h2>
        <p>{s.name} collects personal information necessary to deliver education services, communicate with families, process admissions and payments, and comply with legal obligations. This may include names, contact details, dates of birth, academic records, health information required for pastoral care, and imagery captured at school events.</p>

        <h2 className="mt-6 font-serif text-2xl text-primary">2. How we use information</h2>
        <p>We use personal data to enrol students, teach and assess them, communicate with parents and guardians, issue reports and certificates, manage finance and facilities, safeguard children, and improve our services. We do not sell personal data.</p>

        <h2 className="mt-6 font-serif text-2xl text-primary">3. Sharing and disclosure</h2>
        <p>We share data only with authorised staff, contracted service providers (bound by confidentiality), examination boards, and where required by law. International transfers, if any, are protected by appropriate safeguards.</p>

        <h2 className="mt-6 font-serif text-2xl text-primary">4. Retention</h2>
        <p>Records are retained in line with our records retention schedule and applicable law.</p>

        <h2 className="mt-6 font-serif text-2xl text-primary">5. Your rights</h2>
        <p>You may request access, correction, or deletion of your personal data, subject to legal exemptions. To make a request, contact us at <a href={`mailto:${s.email ?? ""}`} className="text-secondary">{s.email ?? "the school office"}</a>.</p>

        <h2 className="mt-6 font-serif text-2xl text-primary">6. Contact</h2>
        <p>{s.name}{s.address ? ` · ${s.address}` : ""}{s.phone ? ` · ${s.phone}` : ""}</p>
      </article>
    </SiteShell>
  );
}
