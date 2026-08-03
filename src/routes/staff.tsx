import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { SiteShell, PageHero } from "@/components/site/SiteShell";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";
import { ValidatedImage } from "@/components/site/ValidatedImage";

const q = (id: string) => queryOptions({
  queryKey: ["staff", id],
  queryFn: async () => (await supabase.from("staff").select("id,school_id,department_id,name,title,bio,photo_url,is_leadership,sort_order,role_title,staff_type").eq("school_id", id).order("sort_order")).data ?? [],
});

export const Route = createFileRoute("/staff")({
  head: () => ({ meta: [{ title: "Staff" }, { name: "description", content: "Meet our teaching staff." }] }),
  component: Staff,
});

function Staff() {
  const s = useSchool();
  const { data } = useSuspenseQuery(q(s.id));
  const teachers = data.filter((d) => !d.is_leadership);
  return (
    <SiteShell>
      <PageHero eyebrow="Our people" title="A community of educators" />
      <section className="container-page py-20">
        {teachers.length === 0 ? (
          <p className="text-muted-foreground">Staff profiles are being updated.</p>
        ) : (
          <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {teachers.map((m) => (
              <article key={m.id}>
                <div className="crest-frame aspect-[3/4] overflow-hidden rounded-sm bg-muted">
                  <ValidatedImage src={m.photo_url} role="teachers" alt={m.name} className="h-full w-full" />
                </div>
                <p className="mt-4 font-serif text-lg text-primary">{m.name}</p>
                {m.title && <p className="text-xs uppercase tracking-widest text-muted-foreground">{m.title}</p>}
              </article>
            ))}
          </div>
        )}
      </section>
    </SiteShell>
  );
}
