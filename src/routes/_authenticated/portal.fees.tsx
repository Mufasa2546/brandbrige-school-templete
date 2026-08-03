import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/portal/ModulePlaceholder";

export const Route = createFileRoute("/_authenticated/portal/fees")({
  component: () => (
    <ModulePlaceholder
      title="Fees & billing"
      subtitle="Invoices, statements and payments"
      description="Term invoices, receipts, and secure online payments will appear here. Payment gateway integration is scheduled for the next release."
    />
  ),
});
