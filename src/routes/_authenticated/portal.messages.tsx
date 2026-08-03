import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/portal/ModulePlaceholder";

export const Route = createFileRoute("/_authenticated/portal/messages")({
  component: () => (
    <ModulePlaceholder
      title="Messages"
      subtitle="School announcements and inbox"
      description="Announcements from the school, class updates and direct messages."
    />
  ),
});
