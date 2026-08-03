import { createFileRoute } from "@tanstack/react-router";
import { SiteShell, PageHero } from "@/components/site/SiteShell";
import { useSchool } from "@/lib/school-hook";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [{ title: "About Us" }, { name: "description", content: "Our history, mission, and values." }] }),
  component: About,
});

function About() {
  const s = useSchool();
  return (
    <SiteShell>
      <PageHero eyebrow="About us" title={`The story of ${s.short_name ?? s.name}`} description={s.motto ?? undefined} />
      <section className="container-page grid gap-16 py-20 md:grid-cols-2">
        <article>
          <h2 className="font-serif text-3xl text-primary">Our history</h2>
          <span className="my-4 block gold-rule" />
          <p className="whitespace-pre-line text-foreground/85">{s.history || "History coming soon."}</p>
        </article>
        <article className="space-y-10">
          <div>
            <h2 className="font-serif text-3xl text-primary">Mission</h2>
            <span className="my-4 block gold-rule" />
            <p className="text-foreground/85">{s.mission}</p>
          </div>
          <div>
            <h2 className="font-serif text-3xl text-primary">Vision</h2>
            <span className="my-4 block gold-rule" />
            <p className="text-foreground/85">{s.vision}</p>
          </div>
        </article>
      </section>
      {s.values_list && s.values_list.length > 0 && (
        <section className="bg-parchment/60 py-16">
          <div className="container-page">
            <p className="text-xs uppercase tracking-[0.3em] text-secondary">What we stand for</p>
            <h2 className="mt-2 font-serif text-3xl text-primary">Our values</h2>
            <span className="my-4 block gold-rule" />
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {s.values_list.map((v) => (
                <div key={v} className="crest-frame rounded-sm bg-card p-6 text-center">
                  <p className="font-serif text-2xl text-primary">{v}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </SiteShell>
  );
}
