import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      const school = (location.search as { school?: string } | undefined)?.school;
      throw redirect({
        to: "/auth",
        search: {
          redirect: location.href,
          ...(school ? { school } : {}),
        } as never,
      });
    }
    return { user: data.user };
  },
  component: () => <Outlet />,
});
