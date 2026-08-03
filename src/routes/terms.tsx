import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site/SiteShell";
import { useSchool } from "@/lib/school-hook";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service" },
      { name: "description", content: "Terms governing use of our website and online portals." },
      { property: "og:title", content: "Terms of Service" },
      { property: "og:description", content: "Terms governing use of our website and online portals." },
    ],
  }),
  component: Terms,
});

function Terms() {
  const s = useSchool();
  return (
    <SiteShell>
      <article className="container-page prose prose-neutral max-w-3xl py-16 md:py-24">
        <p className="text-xs uppercase tracking-[0.3em] text-secondary">Legal</p>
        <h1 className="mt-2 font-serif text-4xl text-primary md:text-5xl">Terms of Service</h1>
        <span className="my-5 block gold-rule" />
        <p className="text-sm text-muted-foreground">Last updated: {new Date().toLocaleDateString(undefined, { year: "numeric", month: "long" })}</p>

        <h2 className="mt-8 font-serif text-2xl text-primary">1. Acceptance</h2>
        <p>By accessing this website or any of the {s.name} online portals, you agree to these terms.</p>

        <h2 className="mt-6 font-serif text-2xl text-primary">2. Accounts and security</h2>
        <p>Portal accounts are issued to students, parents, staff and approved third parties. You are responsible for keeping your credentials confidential and for all activity under your account. Notify the school immediately of any suspected unauthorised access.</p>

        <h2 className="mt-6 font-serif text-2xl text-primary">3. Acceptable use</h2>
        <p>You agree not to misuse the site or portals, including attempting to access data you are not authorised to view, uploading harmful content, or interfering with normal operation.</p>

        <h2 className="mt-6 font-serif text-2xl text-primary">4. Intellectual property</h2>
        <p>All content on this site — including text, images, logos and course materials — belongs to {s.name} or its licensors and may not be reproduced without permission.</p>

        <h2 className="mt-6 font-serif text-2xl text-primary">5. Payments</h2>
        <p>Online payments made through the portal are processed by our payment providers under their own terms. Fees are non-refundable except where stated in the fee policy.</p>

        <h2 className="mt-6 font-serif text-2xl text-primary">6. Changes</h2>
        <p>We may update these terms from time to time. Continued use of the site indicates acceptance of the updated terms.</p>

        <h2 className="mt-6 font-serif text-2xl text-primary">7. Contact</h2>
        <p>Questions about these terms: <a href={`mailto:${s.email ?? ""}`} className="text-secondary">{s.email ?? "the school office"}</a>.</p>
      </article>
    </SiteShell>
  );
}
