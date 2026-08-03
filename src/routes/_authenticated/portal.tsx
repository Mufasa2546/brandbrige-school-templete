import { createFileRoute, Link, Outlet, useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchoolOptional } from "@/lib/school-hook";
import { loadMyRoles, STAFF_ROLES, TEACHER_ROLES, type AppRole } from "@/lib/portal";
import {
  ArrowLeft,
  BookOpen,
  Bus,
  CalendarCheck,
  ClipboardCheck,
  CreditCard,
  FileText,
  GraduationCap,
  Home,
  Library,
  LogOut,
  Menu,
  MessageSquare,
  Stethoscope,
  UserSquare2,
  Users,
} from "lucide-react";
import { HomeworkNotifications } from "@/components/portal/HomeworkNotifications";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { DevBanner } from "@/components/dev/DevBanner";
import { HqContextBar } from "@/components/site/HqContextBar";
import { SchoolSwitcher } from "@/components/site/SchoolSwitcher";

export const Route = createFileRoute("/_authenticated/portal")({
  component: PortalLayout,
});

type NavItem = { to: string; label: string; icon: any; exact?: boolean; section?: string };

function buildNav(roles: AppRole[]): NavItem[] {
  const isTeacher = roles.some((r) => TEACHER_ROLES.includes(r));
  const isStudent = roles.includes("student");
  const isParent = roles.includes("parent");
  const isStaff = roles.some((r) => STAFF_ROLES.includes(r));

  const home: NavItem = isTeacher
    ? { to: "/portal/teacher", label: "Dashboard", icon: Home, exact: true }
    : isStudent
    ? { to: "/portal/student", label: "Dashboard", icon: Home, exact: true }
    : isParent
    ? { to: "/portal/parent", label: "Dashboard", icon: Home, exact: true }
    : isStaff
    ? { to: "/portal/staff", label: "Dashboard", icon: Home, exact: true }
    : { to: "/portal", label: "Overview", icon: Home, exact: true };

  const items: NavItem[] = [home];

  if (isTeacher) {
    items.push(
      { to: "/portal/teach", label: "My classes", icon: GraduationCap, section: "Teaching" },
      { to: "/portal/homework", label: "Homework", icon: ClipboardCheck, section: "Teaching" },
    );
  }
  if (isStudent) {
    items.push(
      { to: "/portal/me", label: "My results", icon: BookOpen, section: "Academic" },
      { to: "/portal/me-attendance", label: "Attendance", icon: CalendarCheck, section: "Academic" },
      { to: "/portal/my-homework", label: "Homework", icon: FileText, section: "Academic" },
    );
  }
  if (isParent) {
    items.push(
      { to: "/portal/children", label: "My children", icon: Users, section: "Family" },
      { to: "/portal/child-homework", label: "Homework tracker", icon: ClipboardCheck, section: "Family" },
    );
  }

  // Modules (route to a shared "coming soon" screen; still discoverable)
  const modules: NavItem[] = [
    { to: "/portal/fees", label: "Fees & billing", icon: CreditCard, section: "Modules" },
    { to: "/portal/library", label: "Library", icon: Library, section: "Modules" },
    { to: "/portal/transport", label: "Transport", icon: Bus, section: "Modules" },
    { to: "/portal/medical", label: "Medical", icon: Stethoscope, section: "Modules" },
    { to: "/portal/messages", label: "Messages", icon: MessageSquare, section: "Modules" },
  ];
  items.push(...modules);

  if (isStaff) {
    items.push({ to: "/portal/staff", label: "Staff hub", icon: UserSquare2, section: "Staff" });
  }

  return items;
}

function PortalLayout() {
  const s = useSchoolOptional();
  const loc = useLocation();
  const navigate = useNavigate();
  const router = useRouter();
  const [roles, setRoles] = useState<AppRole[] | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!s) {
      setRoles(null);
      return;
    }
    loadMyRoles(s.id).then(setRoles);
  }, [s?.id]);

  const nav = useMemo(() => buildNav(roles ?? []), [roles]);

  // Warm the portal routes this user can reach so navigation feels instant.
  useEffect(() => {
    if (!nav.length) return;
    const timer = setTimeout(() => {
      for (const item of nav) void router.preloadRoute({ to: item.to }).catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [nav, router]);

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  }

  const schoolLabel = s?.short_name ?? s?.name ?? "Brandbridge";

  const grouped = useMemo(() => {
    const map = new Map<string, NavItem[]>();
    for (const item of nav) {
      const key = item.section ?? "";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    }
    return Array.from(map.entries());
  }, [nav]);

  const SidebarContent = (
    <>
      <Link to="/" className="block" onClick={() => setMobileOpen(false)}>
        <p className="text-xs uppercase tracking-[0.3em] text-secondary">{schoolLabel}</p>
        <p className="mt-1 font-serif text-xl text-primary">Portal</p>
      </Link>
      <span className="my-6 block gold-rule" />
      <nav className="space-y-4">
        {grouped.map(([section, items]) => (
          <div key={section || "root"} className="space-y-1">
            {section && (
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                {section}
              </p>
            )}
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
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <button
        onClick={signOut}
        className="mt-8 flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"
      >
        <LogOut className="h-4 w-4" /> Sign out
      </button>
    </>
  );

  if (!s) {
    return <PortalTenantRequired onSignOut={signOut} />;
  }

  return (
    <div className="min-h-screen bg-parchment md:grid md:grid-cols-[260px_1fr]">
      <aside className="hidden border-r border-border bg-card p-6 md:block">{SidebarContent}</aside>
      <div className="flex flex-col">
        <HqContextBar area="Portal" />
        <DevBanner />
        <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b border-border bg-card px-4 py-3 md:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              aria-label="Go back"
              onClick={() => {
                if (typeof window !== "undefined" && window.history.length > 1) {
                  window.history.back();
                } else {
                  window.location.href = "/";
                }
              }}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-sm border border-border/70 bg-background text-foreground/80 transition-colors hover:border-accent hover:text-primary md:h-10 md:w-10"
            >
              <ArrowLeft className="h-4 w-4 md:h-5 md:w-5" />
            </button>
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Open portal navigation" className="min-h-11 min-w-11 md:hidden">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 overflow-y-auto p-6">
                {SidebarContent}
              </SheetContent>
            </Sheet>
          </div>
          <div className="col-start-3 justify-self-end">
            <HomeworkNotifications />
          </div>
        </header>
        <main className="flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function PortalTenantRequired({ onSignOut }: { onSignOut: () => void }) {
  return (
    <div className="min-h-screen bg-parchment">
      <DevBanner />
      <main className="flex min-h-[calc(100vh-2rem)] items-center justify-center px-4 py-12">
        <section className="w-full max-w-xl rounded-sm border border-border bg-card p-6 text-center shadow-sm md:p-8">
          <p className="text-xs uppercase tracking-[0.3em] text-secondary">Brandbridge platform</p>
          <h1 className="mt-3 font-serif text-4xl text-primary">Select a school to open portals</h1>
          <span className="mx-auto my-5 block gold-rule" />
          <p className="mx-auto max-w-md text-sm leading-6 text-muted-foreground">
            Student, parent, teacher, and staff portals are school-scoped and need an active tenant before account roles and school data can load.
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
