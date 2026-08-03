import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { loadMyRoles, pickPortalHome, type AppRole } from "@/lib/portal";
import { useSchool } from "@/lib/school-hook";
import { LoadingBlock } from "@/components/ui/spinner";

export const Route = createFileRoute("/_authenticated/portal/")({
  component: PortalIndex,
});

function PortalIndex() {
  const school = useSchool();
  const navigate = useNavigate();
  const [roles, setRoles] = useState<AppRole[] | null>(null);

  useEffect(() => {
    loadMyRoles(school.id).then((r) => {
      setRoles(r);
      const home = pickPortalHome(r);
      if (home !== "/portal") navigate({ to: home, replace: true });
    });
  }, [navigate, school.id]);

  if (!roles) return <LoadingBlock />;

  return (
    <div>
      <p className="text-xs uppercase tracking-[0.3em] text-secondary">Portal</p>
      <h1 className="mt-2 font-serif text-4xl text-primary">Welcome</h1>
      <span className="my-4 block gold-rule" />
      <p className="text-muted-foreground">
        Your account has no assigned role yet. Please ask your school administrator to grant you access.
      </p>
    </div>
  );
}
