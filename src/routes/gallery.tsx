import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { SiteShell, PageHero } from "@/components/site/SiteShell";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";
import { ValidatedImage } from "@/components/site/ValidatedImage";

const q = (id: string) => queryOptions({
  queryKey: ["gallery", id],
  queryFn: async () => (await supabase.from("gallery_images").select("*").eq("school_id", id).order("sort_order")).data ?? [],
});

export const Route = createFileRoute("/gallery")({
  head: () => ({ meta: [{ title: "Gallery" }, { name: "description", content: "Life at the school in pictures." }] }),
  component: Gallery,
});

function Gallery() {
  const s = useSchool();
  const { data } = useSuspenseQuery(q(s.id));
  return (
    <SiteShell>
      <PageHero eyebrow="Gallery" title="Moments from the school year" />
      <section className="container-page py-20">
        {data.length === 0 ? (
          <p className="text-muted-foreground">Photos are on the way.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {data.map((g) => (
              <figure key={g.id} className="crest-frame aspect-square overflow-hidden rounded-sm bg-muted">
                <ValidatedImage
                  src={g.image_url}
                  role="gallery"
                  alt={g.caption ?? ""}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform hover:scale-105"
                />
              </figure>
            ))}
          </div>
        )}
      </section>
    </SiteShell>
  );
}
