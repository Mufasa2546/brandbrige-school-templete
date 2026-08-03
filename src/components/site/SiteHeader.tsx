import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X, LogIn, LayoutDashboard, ArrowLeft, ShieldCheck } from "lucide-react";
import { useSchoolOptional } from "@/lib/school-hook";
import { supabase } from "@/integrations/supabase/client";
import { loadMyRoles, pickPortalHome } from "@/lib/portal";
import { cn } from "@/lib/utils";
import { SchoolSwitcher } from "@/components/site/SchoolSwitcher";
import { ValidatedImage } from "@/components/site/ValidatedImage";


type NavItem = { to: string; label: string; exact?: boolean };
const TENANT_NAV: NavItem[] = [
  { to: "/", label: "Home", exact: true },
  { to: "/about", label: "About" },
  { to: "/academics", label: "Academics" },
  { to: "/admissions", label: "Admissions" },
  { to: "/student-life", label: "Student Life" },
  { to: "/news", label: "News" },
  { to: "/events", label: "Events" },
  { to: "/gallery", label: "Gallery" },
  { to: "/downloads", label: "Downloads" },
  { to: "/parents", label: "Parents" },
  { to: "/alumni", label: "Alumni" },
  { to: "/portals", label: "Portals" },
  { to: "/contact", label: "Contact" },
];
const PLATFORM_NAV: NavItem[] = [
  { to: "/", label: "Home", exact: true },
  { to: "/#services", label: "Services" },
  { to: "/#pricing", label: "Pricing" },
  { to: "/#schools", label: "Schools" },
  { to: "/#contact", label: "Contact" },
];

export function SiteHeader() {
  const school = useSchoolOptional();
  const isPlatform = !school;
  const NAV = isPlatform ? PLATFORM_NAV : TENANT_NAV;
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [portalHref, setPortalHref] = useState<string | null>(null);
  const isHome = location.pathname === "/";

  useEffect(() => {
    let mounted = true;
    async function refresh() {
      const { data } = await supabase.auth.getUser();
      if (!mounted) return;
      if (!data.user) { setPortalHref(null); return; }
      const roles = await loadMyRoles(school?.id ?? null);
      if (!mounted) return;
      setPortalHref(pickPortalHome(roles));
    }
    refresh();
    const onTenantChange = () => refresh();
    window.addEventListener("bb:tenant-changed", onTenantChange);
    const { data: sub } = supabase.auth.onAuthStateChange(() => refresh());
    return () => { mounted = false; window.removeEventListener("bb:tenant-changed", onTenantChange); sub.subscription.unsubscribe(); };
  }, [school?.id]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock body scroll when the mobile menu is open
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-all duration-300",
        scrolled
          ? "border-b border-border/70 bg-background/90 shadow-sm backdrop-blur-md"
          : "bg-background/70 backdrop-blur",
      )}
    >
      <div
        className={cn(
          "container-page grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 transition-[height] duration-300 sm:gap-3 [@media(min-width:1900px)]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]",
          scrolled ? "h-14 md:h-16" : "h-16 md:h-20",
        )}
      >
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {!isHome && (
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
              className="grid h-9 w-9 shrink-0 place-items-center rounded-sm border border-border/70 bg-background text-foreground/80 transition-colors hover:border-accent hover:text-primary sm:h-10 sm:w-10"
            >
              <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          )}
          <Link to="/" className="flex min-w-0 items-center gap-2 sm:gap-3">
            {school && (
              <ValidatedImage
                src={school.logo_url}
                role="logos"
                tenantName={school.name}
                primaryColor={school.primary_color}
                accentColor={school.accent_color}
                alt={school.name}
                className={cn(
                  "shrink-0 rounded-sm object-contain transition-all duration-300",
                  scrolled ? "h-9 w-9" : "h-11 w-11",
                )}
              />
            )}
            <div className="min-w-0">
              <p className="truncate font-serif text-lg leading-tight text-primary sm:text-xl">
                {school ? (school.short_name ?? school.name) : "Brandbridge"}
              </p>
              {school?.motto ? (
                <p className="hidden truncate text-[10px] uppercase tracking-[0.22em] text-muted-foreground sm:block">
                  {school.motto}
                </p>
              ) : !school ? (
                <p className="hidden truncate text-[10px] uppercase tracking-[0.22em] text-muted-foreground sm:block">
                  School Website Platform
                </p>
              ) : null}
            </div>
          </Link>
        </div>

        <nav className="hidden min-w-0 max-w-full items-center justify-center gap-3 overflow-hidden [@media(min-width:1900px)]:flex">
          {NAV.map((n) =>
            isPlatform ? (
              <a
                key={n.to}
                href={n.to}
                className="link-underline whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.12em] text-foreground/75 transition-colors hover:text-primary"
              >
                {n.label}
              </a>
            ) : (
              <Link
                key={n.to}
                to={n.to}
                className="link-underline whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.12em] text-foreground/75 transition-colors hover:text-primary"
                activeProps={{ className: "text-primary" }}
                activeOptions={{ exact: n.exact }}
              >
                {n.label}
              </Link>
            ),
          )}
        </nav>

        <div className="flex min-w-0 items-center justify-end gap-2">
          <SchoolSwitcher className="hidden xl:block" />
          {portalHref ? (
            <Link
              to={portalHref}
              className="hidden items-center gap-1.5 rounded-sm border border-primary/30 px-3 py-2 text-[11px] font-medium uppercase tracking-[0.18em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground lg:inline-flex"
            >
              <LayoutDashboard className="h-3.5 w-3.5" /> Portal
            </Link>
          ) : (
            <Link
              to="/auth"
              className="hidden items-center gap-1.5 rounded-sm border border-primary/30 px-3 py-2 text-[11px] font-medium uppercase tracking-[0.18em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground lg:inline-flex"
            >
              <LogIn className="h-3.5 w-3.5" /> Sign in
            </Link>
          )}
          {isPlatform ? (
            <Link
              to="/auth"
              search={{ redirect: "/brandbridge" } as never}
              className="btn-shine hidden items-center gap-2 rounded-sm bg-accent px-5 py-2.5 text-xs font-medium uppercase tracking-[0.2em] text-accent-foreground transition-transform hover:-translate-y-0.5 xl:inline-flex"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Super Admin
            </Link>
          ) : (
            <Link
              to="/admissions"
              className="btn-shine hidden items-center gap-2 rounded-sm bg-accent px-5 py-2.5 text-xs font-medium uppercase tracking-[0.2em] text-accent-foreground transition-transform hover:-translate-y-0.5 xl:inline-flex"
            >
              Apply Now
            </Link>
          )}
          <button
            aria-label="Toggle navigation menu"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-sm border border-border/70 bg-background transition-colors hover:border-accent hover:text-accent [@media(min-width:1900px)]:hidden"
          >
            <span className="relative block h-5 w-5">
              <Menu
                className={cn(
                  "absolute inset-0 h-5 w-5 transition-all duration-300",
                  open ? "rotate-90 opacity-0" : "rotate-0 opacity-100",
                )}
              />
              <X
                className={cn(
                  "absolute inset-0 h-5 w-5 transition-all duration-300",
                  open ? "rotate-0 opacity-100" : "-rotate-90 opacity-0",
                )}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      <div
        className={cn(
          "fixed inset-x-0 top-[var(--bb-header-offset,4rem)] z-40 origin-top overflow-hidden bg-background/98 backdrop-blur-md transition-[max-height,opacity] duration-500 ease-out [@media(min-width:1900px)]:hidden",
          open ? "max-h-[calc(100dvh-4rem)] opacity-100 border-b border-border" : "max-h-0 opacity-0",
        )}
        aria-hidden={!open}
      >
        <nav className="container-page flex flex-col py-4">
          {NAV.map((n, i) => {
            const cls = cn(
              "group flex items-center justify-between border-b border-border/50 py-4 text-base font-medium text-foreground/85 transition-all",
              open ? "translate-x-0 opacity-100" : "translate-x-4 opacity-0",
            );
            const style = { transitionDelay: open ? `${i * 40 + 60}ms` : "0ms", transitionProperty: "transform, opacity, color" };
            return isPlatform ? (
              <a key={n.to} href={n.to} onClick={() => setOpen(false)} className={cls} style={style}>
                <span className="font-serif text-xl">{n.label}</span>
                <span className="text-accent transition-transform group-hover:translate-x-1">→</span>
              </a>
            ) : (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                className={cls}
                style={style}
                activeProps={{ className: "text-primary" }}
                activeOptions={{ exact: n.exact }}
              >
                <span className="font-serif text-xl">{n.label}</span>
                <span className="text-accent transition-transform group-hover:translate-x-1">→</span>
              </Link>
            );
          })}
          {isPlatform ? (
            <Link
              to="/auth"
              search={{ redirect: "/brandbridge" } as never}
              onClick={() => setOpen(false)}
              className="btn-shine mt-5 inline-flex items-center justify-center gap-2 rounded-sm bg-accent px-6 py-3.5 text-sm font-medium uppercase tracking-[0.2em] text-accent-foreground"
            >
              <ShieldCheck className="h-4 w-4" /> Super Admin
            </Link>
          ) : (
            <Link
              to="/admissions"
              onClick={() => setOpen(false)}
              className="btn-shine mt-5 inline-flex items-center justify-center rounded-sm bg-accent px-6 py-3.5 text-sm font-medium uppercase tracking-[0.2em] text-accent-foreground"
            >
              Apply Now
            </Link>
          )}
          <Link
            to={portalHref ?? "/auth"}
            onClick={() => setOpen(false)}
            className="mt-3 inline-flex items-center justify-center gap-2 rounded-sm border border-primary/40 px-6 py-3.5 text-sm font-medium uppercase tracking-[0.2em] text-primary"
          >
            {portalHref ? (<><LayoutDashboard className="h-4 w-4" /> Go to Portal</>) : (<><LogIn className="h-4 w-4" /> Sign in</>)}
          </Link>
        </nav>
      </div>
    </header>
  );
}
