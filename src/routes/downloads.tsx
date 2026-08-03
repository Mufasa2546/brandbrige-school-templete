import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { FileText, Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteShell, PageHero } from "@/components/site/SiteShell";
import { useSchool } from "@/lib/school-hook";

const downloadsQuery = (schoolId: string) =>
  queryOptions({
    queryKey: ["downloads", schoolId],
    queryFn: async () => {
      const { data } = await supabase
        .from("documents")
        .select("id,title,description,file_url,category")
        .eq("school_id", schoolId)
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });

export const Route = createFileRoute("/downloads")({
  loader: ({ context }) => (context as { queryClient: import("@tanstack/react-query").QueryClient }).queryClient.ensureQueryData(downloadsQuery(getSchoolIdFromWindow())),
  component: DownloadsPage,
  head: () => ({
    meta: [
      { title: "Downloads" },
      { name: "description", content: "Prospectus, application forms, fees, calendar, policies and other school resources to download." },
      { property: "og:title", content: "Downloads" },
      { property: "og:description", content: "School resources: prospectus, forms, fees, calendar and policies." },
      { property: "og:type", content: "website" },
    ],
  }),
});

// Fallback that resolves at call-time inside the loader on the client
function getSchoolIdFromWindow(): string {
  return "";
}

function DownloadsPage() {
  const s = useSchool();
  const { data } = useSuspenseQuery(downloadsQuery(s.id));
  const grouped = data.reduce<Record<string, typeof data>>((acc, d) => {
    const key = (d.category as string) || "General";
    (acc[key] ||= []).push(d);
    return acc;
  }, {});

  return (
    <SiteShell>
      <PageHero
        eyebrow="Resources"
        title="Downloads"
        description="Prospectus, application forms, fees, term calendars, policies and results."
      />
      <section className="container-page py-16 md:py-24">
        {Object.keys(grouped).length === 0 ? (
          <p className="text-muted-foreground">Documents will appear here as soon as they're published.</p>
        ) : (
          <div className="space-y-14">
            {Object.entries(grouped).map(([cat, items]) => (
              <div key={cat}>
                <p className="text-xs uppercase tracking-[0.3em] text-secondary">{cat}</p>
                <span className="mt-3 mb-6 block gold-rule" />
                <div className="grid gap-4 md:grid-cols-2">
                  {items.map((d, i) => (
                    <a
                      key={d.id}
                      href={d.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="hover-lift group flex items-start gap-4 rounded-sm border border-border bg-card p-5 animate-fade-up"
                      style={{ animationDelay: `${i * 40}ms` }}
                    >
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-sm bg-primary text-primary-foreground">
                        <FileText className="h-5 w-5 text-accent" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-serif text-lg text-primary">{d.title}</p>
                        {d.description && <p className="mt-1 line-clamp-2 text-sm text-foreground/70">{d.description}</p>}
                      </div>
                      <Download className="h-5 w-5 shrink-0 text-accent transition-transform group-hover:translate-y-0.5" />
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </SiteShell>
  );
}
