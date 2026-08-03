import { createFileRoute, Link, Outlet, useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  BarChart3, Building2, CreditCard, FileClock, Globe, LifeBuoy,
  LogOut, Menu, MessageSquare, Plug, Settings, User, Users,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { rememberHqPath, useIsSuperAdmin } from "@/lib/hq";

export const Route = createFileRoute("/_authenticated/brandbridge")({
  component: HqLayout,
});

const NAV: { to: string; label: string; icon: any; exact?: boolean; section: string }[] = [
  { to: "/brandbridge", label: "Schools", icon: Building2, exact: true, section: "Platform" },
  { to: "/brandbridge/users", label: "Users", icon: Users, section: "Platform" },
  { to: "/brandbridge/platform-settings", label: "Platform settings", icon: Settings, section: "Platform" },
  { to: "/brandbridge/billing", label: "Billing", icon: CreditCard, section: "Commercial" },
  { to: "/brandbridge/domains", label: "Domains", icon: Globe, section: "Commercial" },
  { to: "/brandbridge/leads", label: "Demo requests", icon: MessageSquare, section: "Commercial" },
  { to: "/brandbridge/support", label: "Support tickets", icon: LifeBuoy, section: "Operations" },
  { to: "/brandbridge/analytics", label: "Analytics", icon: BarChart3, section: "Operations" },
  { to: "/brandbridge/logs", label: "Logs", icon: FileClock, section: "Operations" },
  { to: "/brandbridge/integrations", label: "Integrations", icon: Plug, section: "Operations" },
  { to: "/brandbridge/profile", label: "Profile", icon: User, section: "Account" },
];

function HqLayout() {
  const isSuper = useIsSuperAdmin();
  const loc = useLocation();
  const navigate = useNavigate();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    rememberHqPath(loc.pathname);
  }, [loc.pathname]);

  // Warm up the routes an admin is most likely to open next so navigation is instant.
  useEffect(() => {
    if (!isSuper) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      for (const item of NAV) {
        if (cancelled) break;
        void router.preloadRoute({ to: item.to }).catch(() => {});
      }
    }, 400);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [isSuper, router]);


  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  }

  const sections = useMemo(() => {
    const map = new Map<string, typeof NAV>();
    for (const item of NAV) {
      const list = map.get(item.section) ?? [];
      list.push(item);
      map.set(item.section, list);
    }
    return Array.from(map.entries());
  }, []);

  const SidebarContent = (
    <>
      <Link to="/brandbridge" className="block" onClick={() => setMobileOpen(false)}>
        <p className="text-xs uppercase tracking-[0.3em] text-accent">Brandbridge</p>
        <p className="mt-1 font-serif text-xl text-primary">HQ Dashboard</p>
      </Link>
      <span className="my-5 block gold-rule" />
      <nav className="space-y-5">
        {sections.map(([section, items]) => (
          <div key={section}>
            <p className="mb-1 px-3 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{section}</p>
            <div className="space-y-1">
              {items.map((item) => {
                const active = item.exact ? loc.pathname === item.to : loc.pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-sm px-3 py-2 text-sm transition-colors ${
                      active ? "bg-primary text-primary-foreground" : "text-foreground/80 hover:bg-muted"
                    }`}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <button onClick={signOut} className="mt-8 flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">
        <LogOut className="h-4 w-4" /> Sign out
      </button>
    </>
  );

  if (isSuper === null) {
    return (
      <div className="min-h-screen bg-parchment lg:grid lg:grid-cols-[264px_1fr]">
        <aside className="hidden border-r border-border bg-card p-6 lg:block">{SidebarContent}</aside>
        <main className="min-w-0 flex-1 space-y-4 p-4 md:p-8">
          <div className="h-8 w-56 animate-pulse rounded-sm bg-muted" />
          <div className="h-4 w-80 animate-pulse rounded-sm bg-muted" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-sm bg-muted" />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-sm bg-muted" />
        </main>
      </div>
    );
  }


  if (!isSuper) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-parchment px-4">
        <div className="max-w-md rounded-sm border border-border bg-card p-8 text-center">
          <h1 className="font-serif text-3xl text-primary">Platform administration</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            This area is restricted to Brandbridge super administrators.
          </p>
          <Button asChild className="mt-6"><Link to="/">Return home</Link></Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-parchment lg:grid lg:grid-cols-[264px_1fr]">
      <aside className="hidden border-r border-border bg-card p-6 lg:block">{SidebarContent}</aside>
      <div className="flex min-w-0 flex-col">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-card px-4 py-3 lg:hidden">
          <Link to="/brandbridge" className="min-w-0">
            <p className="truncate text-xs uppercase tracking-[0.3em] text-accent">Brandbridge</p>
            <p className="font-serif text-lg text-primary">HQ Dashboard</p>
          </Link>
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open HQ navigation" className="min-h-11 min-w-11 shrink-0">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 overflow-y-auto p-6">{SidebarContent}</SheetContent>
          </Sheet>
        </header>
        <main className="min-w-0 flex-1 overflow-x-hidden p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
