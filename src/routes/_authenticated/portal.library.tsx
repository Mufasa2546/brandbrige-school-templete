import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/portal/ModulePlaceholder";

export const Route = createFileRoute("/_authenticated/portal/library")({
  component: () => (
    <ModulePlaceholder
      title="Library"
      subtitle="Catalogue, loans and reservations"
      description="Browse the school library catalogue, place reservations and see current loans."
    />
  ),
});
