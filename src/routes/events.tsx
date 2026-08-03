import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { SiteShell, PageHero } from "@/components/site/SiteShell";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";
import { ValidatedImage } from "@/components/site/ValidatedImage";

const q = (id: string) => queryOptions({
  queryKey: ["events-all", id],
  queryFn: async () => (await supabase.from("events").select("*").eq("school_id", id).eq("published", true).order("starts_at")).data ?? [],
});

export const Route = createFileRoute("/events")({
  head: () => ({ meta: [{ title: "Events" }, { name: "description", content: "Upcoming events and school calendar." }] }),
  component: Events,
});

function Events() {
  const s = useSchool();
  const { data } = useSuspenseQuery(q(s.id));
  return (
    <SiteShell>
      <PageHero eyebrow="Events" title="Upcoming happenings" />
      <section className="container-page py-16">
        {data.length === 0 ? (
          <p className="text-muted-foreground">No events scheduled yet.</p>
        ) : (
          <ul className="divide-y divide-border rounded-sm border border-border bg-card">
            {data.map((e) => {
              const d = new Date(e.starts_at);
              return (
                <li key={e.id} className="grid gap-4 p-6 sm:grid-cols-[8rem_1fr] sm:items-start sm:gap-6">
                  <div className="relative crest-frame aspect-[4/3] overflow-hidden rounded-sm bg-muted">
                    <ValidatedImage src={e.cover_image_url} role="events" alt={e.title} className="h-full w-full" />
                    <div className="absolute left-2 top-2 grid h-16 w-16 place-items-center rounded-sm bg-primary text-primary-foreground shadow-sm">
                      <div className="text-center">
                        <p className="text-[10px] uppercase tracking-widest text-accent">{d.toLocaleString(undefined,{month:"short"})}</p>
                        <p className="font-serif text-2xl leading-none">{d.getDate()}</p>
                        <p className="mt-1 text-[9px] text-primary-foreground/70">{d.getFullYear()}</p>
                      </div>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="font-serif text-2xl text-primary">{e.title}</p>
                    <p className="mt-1 text-xs uppercase tracking-widest text-muted-foreground">
                      {d.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}{e.location?` · ${e.location}`:""}
                    </p>
                    {e.description && <p className="mt-3 text-foreground/80">{e.description}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </SiteShell>
  );
}
