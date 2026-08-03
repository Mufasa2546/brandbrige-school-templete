import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { SiteShell, PageHero } from "@/components/site/SiteShell";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";
import { ValidatedImage } from "@/components/site/ValidatedImage";

const q = (id: string) => queryOptions({
  queryKey: ["news", id],
  queryFn: async () => (await supabase.from("news").select("id,slug,title,excerpt,cover_image_url,published_at").eq("school_id", id).eq("published", true).order("published_at", { ascending: false })).data ?? [],
});

export const Route = createFileRoute("/news")({
  head: () => ({ meta: [{ title: "News" }, { name: "description", content: "The latest news from the school." }] }),
  component: News,
});

function News() {
  const s = useSchool();
  const { data } = useSuspenseQuery(q(s.id));
  return (
    <SiteShell>
      <PageHero eyebrow="News" title="Stories from the school" />
      <section className="container-page py-20">
        {data.length === 0 ? (
          <p className="text-muted-foreground">No news yet.</p>
        ) : (
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
            {data.map((n) => (
              <Link key={n.id} to="/news/$slug" params={{ slug: n.slug }} className="group block">
                <div className="crest-frame aspect-[4/3] overflow-hidden rounded-sm bg-muted">
                  <ValidatedImage src={n.cover_image_url} role="news" alt={n.title} className="h-full w-full transition-transform group-hover:scale-105" />
                </div>
                {n.published_at && <p className="mt-4 text-xs uppercase tracking-widest text-muted-foreground">{new Date(n.published_at).toLocaleDateString(undefined,{day:"numeric",month:"long",year:"numeric"})}</p>}
                <p className="mt-2 font-serif text-xl text-primary group-hover:text-secondary">{n.title}</p>
                {n.excerpt && <p className="mt-2 text-sm text-foreground/70">{n.excerpt}</p>}
              </Link>
            ))}
          </div>
        )}
      </section>
    </SiteShell>
  );
}
