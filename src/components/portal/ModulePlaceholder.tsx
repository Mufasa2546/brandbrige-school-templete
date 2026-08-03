import { DashboardHeader, SectionCard } from "@/components/portal/DashboardKit";

export function ModulePlaceholder({ title, subtitle, description }: { title: string; subtitle: string; description: string }) {
  return (
    <div className="space-y-6">
      <DashboardHeader eyebrow="Module" title={title} subtitle={subtitle} />
      <SectionCard title="Coming soon">
        <p className="text-sm text-muted-foreground">{description}</p>
      </SectionCard>
    </div>
  );
}
