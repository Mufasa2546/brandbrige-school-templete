import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { SiteShell } from "@/components/site/SiteShell";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";
import { ValidatedImage } from "@/components/site/ValidatedImage";

const q = (id: string, slug: string) => queryOptions({
  queryKey: ["news", id, slug],
  queryFn: async () => {
    const { data } = await supabase.from("news").select("*").eq("school_id", id).eq("slug", slug).eq("published", true).maybeSingle();
    if (!data) throw notFound();
    return data;
  },
});

export const Route = createFileRoute("/news/$slug")({
  component: NewsDetail,
  head: ({ loaderData }) => ({ meta: [{ title: (loaderData as any)?.title ?? "News" }] }),
  notFoundComponent: () => (
    <SiteShell>
      <div className="container-page py-40 text-center">
        <p className="text-xs uppercase tracking-widest text-accent">Article not found</p>
        <h1 className="mt-3 font-serif text-4xl text-primary">This story doesn't exist</h1>
        <Link to="/news" className="mt-6 inline-flex rounded-sm bg-primary px-5 py-2.5 text-sm text-primary-foreground">All news</Link>
      </div>
    </SiteShell>
  ),
});

function NewsDetail() {
  const s = useSchool();
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(q(s.id, slug));
  return (
    <SiteShell>
      <article className="container-page py-16">
        <Link to="/news" className="text-xs uppercase tracking-widest text-secondary">← All news</Link>
        <h1 className="mt-4 max-w-3xl font-serif text-4xl leading-tight text-primary md:text-5xl">{data.title}</h1>
        {data.published_at && <p className="mt-3 text-xs uppercase tracking-widest text-muted-foreground">{new Date(data.published_at).toLocaleDateString(undefined,{day:"numeric",month:"long",year:"numeric"})}</p>}
        <span className="my-6 block gold-rule" />
        <ValidatedImage src={data.cover_image_url} role="news" alt={data.title} className="crest-frame mb-8 aspect-[16/9] w-full rounded-sm" />
        <div className="prose max-w-3xl whitespace-pre-line text-lg leading-relaxed text-foreground/85">{data.body}</div>
      </article>
    </SiteShell>
  );
}
