import { createFileRoute, Link, Outlet, useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchoolOptional } from "@/lib/school-hook";
import { BookOpen, Calendar, ClipboardCheck, ClipboardList, GraduationCap, Home, Image, LogOut, Menu, Newspaper, Palette, School, Settings, Shield, Users, UserSquare2 } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { DevBanner } from "@/components/dev/DevBanner";
import { SchoolSwitcher } from "@/components/site/SchoolSwitcher";
import { HqContextBar } from "@/components/site/HqContextBar";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminLayout,
});

const NAV: { to: string; label: string; icon: any; exact?: boolean; section?: string }[] = [
  { to: "/admin", label: "Overview", icon: Home, exact: true },
  { to: "/admin/students", label: "Students", icon: UserSquare2, section: "People" },
  { to: "/admin/parents", label: "Parents", icon: Users, section: "People" },
  { to: "/admin/staff", label: "Teachers & staff", icon: GraduationCap, section: "People" },
  { to: "/admin/classes", label: "Classes", icon: School, section: "Academic" },
  { to: "/admin/subjects", label: "Subjects", icon: BookOpen, section: "Academic" },
  { to: "/admin/assignments", label: "Teacher assignments", icon: ClipboardList, section: "Academic" },
  { to: "/admin/news", label: "News", icon: Newspaper, section: "Content" },
  { to: "/admin/events", label: "Events", icon: Calendar, section: "Content" },
  { to: "/admin/gallery", label: "Gallery", icon: Image, section: "Content" },
  { to: "/admin/content-health", label: "Content health", icon: ClipboardCheck, section: "Content" },
  { to: "/admin/branding", label: "Branding", icon: Palette },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

function AdminLayout() {
  const s = useSchoolOptional();
  const loc = useLocation();
  const navigate = useNavigate();
  const router = useRouter();
  const [roles, setRoles] = useState<string[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!s) {
      setRoles([]);
      return;
    }
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: r } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id).or(`school_id.is.null,school_id.eq.${s.id}`);
      setRoles((r ?? []).map((x: any) => x.role));
    });
  }, [s?.id]);

  // Warm the admin routes so switching sections feels instant.
  useEffect(() => {
    if (!s) return;
    const timer = setTimeout(() => {
      for (const item of NAV) void router.preloadRoute({ to: item.to }).catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [s?.id, router]);

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  }

  const schoolLabel = s?.short_name ?? s?.name ?? "Brandbridge";

  const SidebarContent = useMemo(() => (
    <>
      <Link to="/" className="block" onClick={() => setMobileOpen(false)}>
        <p className="text-xs uppercase tracking-[0.3em] text-secondary">{schoolLabel}</p>
        <p className="mt-1 font-serif text-xl text-primary">Admin</p>
      </Link>
      <span className="my-6 block gold-rule" />
      <nav className="space-y-1">
        {NAV.map((item) => {
          const active = item.exact ? loc.pathname === item.to : loc.pathname.startsWith(item.to);
          return (
            <Link key={item.to} to={item.to} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-sm px-3 py-2 text-sm transition-colors ${active ? "bg-primary text-primary-foreground" : "text-foreground/80 hover:bg-muted"}`}>
              <item.icon className="h-4 w-4" />{item.label}
            </Link>
          );
        })}
        {roles.includes("super_admin") && (
          <>
            <Link to="/admin/dev" onClick={() => setMobileOpen(false)} className="mt-4 flex items-center gap-3 rounded-sm border border-amber-500/50 bg-amber-500/5 px-3 py-2 text-sm font-medium text-amber-900">
              <Shield className="h-4 w-4" /> Testing Center
            </Link>
            <Link to="/brandbridge" onClick={() => setMobileOpen(false)} className="mt-2 flex items-center gap-3 rounded-sm border border-accent px-3 py-2 text-sm font-medium text-accent">
              Brandbridge HQ →
            </Link>
          </>
        )}
      </nav>
      <button onClick={signOut} className="mt-8 flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">
        <LogOut className="h-4 w-4" /> Sign out
      </button>
    </>
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [schoolLabel, loc.pathname, roles]);

  if (!s) {
    return <AdminTenantRequired onSignOut={signOut} />;
  }

  return (
    <div className="min-h-screen bg-parchment">
      <HqContextBar area="School admin" />
      <div className="md:grid md:grid-cols-[260px_1fr]">
        <aside className="hidden border-r border-border bg-card p-6 md:block">{SidebarContent}</aside>
        <div className="flex min-w-0 flex-col">
          <DevBanner />
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-card px-4 py-3 md:hidden">
          <Link to="/" className="min-w-0">
            <p className="truncate text-xs uppercase tracking-[0.3em] text-secondary">{schoolLabel}</p>
            <p className="font-serif text-lg text-primary">Admin</p>
          </Link>
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open admin navigation" className="min-h-11 min-w-11 shrink-0">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 overflow-y-auto p-6">
              {SidebarContent}
            </SheetContent>
          </Sheet>
        </header>
        <main className="min-w-0 flex-1 overflow-x-hidden p-4 md:p-8">
          <Outlet />
        </main>
        </div>
      </div>
    </div>
  );
}

function AdminTenantRequired({ onSignOut }: { onSignOut: () => void }) {
  return (
    <div className="min-h-screen bg-parchment">
      <DevBanner />
      <main className="flex min-h-[calc(100vh-2rem)] items-center justify-center px-4 py-12">
        <section className="w-full max-w-xl rounded-sm border border-border bg-card p-6 text-center shadow-sm md:p-8">
          <p className="text-xs uppercase tracking-[0.3em] text-secondary">Brandbridge platform</p>
          <h1 className="mt-3 font-serif text-4xl text-primary">Select a school to open Admin</h1>
          <span className="mx-auto my-5 block gold-rule" />
          <p className="mx-auto max-w-md text-sm leading-6 text-muted-foreground">
            The admin dashboard is school-scoped and needs an active tenant before school data, permissions, branding, and navigation can load.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <SchoolSwitcher />
            <Button asChild variant="outline">
              <Link to="/brandbridge">Brandbridge HQ</Link>
            </Button>
            <Button asChild>
              <Link to="/">Platform home</Link>
            </Button>
          </div>
          <button onClick={onSignOut} className="mt-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </section>
      </main>
    </div>
  );
}
