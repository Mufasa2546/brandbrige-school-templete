import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { SiteShell, PageHero } from "@/components/site/SiteShell";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";

const q = (id: string) => queryOptions({
  queryKey: ["departments", id],
  queryFn: async () => (await supabase.from("departments").select("*").eq("school_id", id).order("sort_order")).data ?? [],
});

export const Route = createFileRoute("/academics")({
  head: () => ({ meta: [{ title: "Academics" }, { name: "description", content: "Our academic programmes and departments." }] }),
  component: Academics,
});

function Academics() {
  const s = useSchool();
  const { data } = useSuspenseQuery(q(s.id));
  return (
    <SiteShell>
      <PageHero eyebrow="Academics" title="A curriculum for tomorrow" description={`We follow the ${s.curriculum?.toUpperCase()} curriculum, complemented by a rich enrichment programme.`} />
      <section className="container-page py-20">
        <h2 className="font-serif text-3xl text-primary">Departments</h2>
        <span className="my-4 block gold-rule" />
        {data.length === 0 ? (
          <p className="text-muted-foreground">Departments are being updated. Please check back soon.</p>
        ) : (
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.map((d) => (
              <article key={d.id} className="crest-frame rounded-sm bg-card p-6">
                <p className="font-serif text-xl text-primary">{d.name}</p>
                <span className="my-3 block gold-rule" />
                {d.description && <p className="text-sm text-foreground/75">{d.description}</p>}
              </article>
            ))}
          </div>
        )}
      </section>
    </SiteShell>
  );
}
