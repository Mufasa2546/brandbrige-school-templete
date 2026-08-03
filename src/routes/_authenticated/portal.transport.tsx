import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/portal/ModulePlaceholder";

export const Route = createFileRoute("/_authenticated/portal/transport")({
  component: () => (
    <ModulePlaceholder
      title="Transport"
      subtitle="Routes, stops and bus assignments"
      description="Bus routes, pick-up points, and daily transport status."
    />
  ),
});
