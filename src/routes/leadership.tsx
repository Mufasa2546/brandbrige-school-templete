import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { SiteShell, PageHero } from "@/components/site/SiteShell";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";
import { ValidatedImage } from "@/components/site/ValidatedImage";

const q = (id: string) => queryOptions({
  queryKey: ["leadership", id],
  queryFn: async () => (await supabase.from("staff").select("id,school_id,department_id,name,title,bio,photo_url,is_leadership,sort_order,role_title,staff_type").eq("school_id", id).eq("is_leadership", true).order("sort_order")).data ?? [],
});

export const Route = createFileRoute("/leadership")({
  head: () => ({ meta: [{ title: "Leadership" }, { name: "description", content: "Our school leadership team." }] }),
  component: Leadership,
});

function Leadership() {
  const s = useSchool();
  const { data } = useSuspenseQuery(q(s.id));
  const items = data.length ? data : ([{ id: "p", name: s.principal_name ?? "Principal", title: "Principal", bio: s.principal_message, photo_url: s.principal_photo_url }, ...(s.vice_principal_name ? [{ id: "vp", name: s.vice_principal_name, title: "Vice Principal", bio: null, photo_url: null }] : [])] as any);
  return (
    <SiteShell>
      <PageHero eyebrow="Leadership" title="Guiding our school" />
      <section className="container-page py-20">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
          {items.map((m: any) => (
            <article key={m.id} className="crest-frame rounded-sm bg-card p-6">
              <div className="aspect-[4/5] overflow-hidden rounded-sm bg-muted">
                <ValidatedImage src={m.photo_url} role="staff" alt={m.name} className="h-full w-full" />
              </div>
              <p className="mt-5 font-serif text-2xl text-primary">{m.name}</p>
              {m.title && <p className="text-xs uppercase tracking-widest text-secondary">{m.title}</p>}
              {m.bio && <p className="mt-3 text-sm text-foreground/80">{m.bio}</p>}
            </article>
          ))}
        </div>
      </section>
    </SiteShell>
  );
}
