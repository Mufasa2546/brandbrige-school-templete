import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/portal/ModulePlaceholder";

export const Route = createFileRoute("/_authenticated/portal/medical")({
  component: () => (
    <ModulePlaceholder
      title="Medical"
      subtitle="Clinic visits and health records"
      description="Health records, allergies, immunisation and clinic visits — visible to parents and school clinic staff."
    />
  ),
});
