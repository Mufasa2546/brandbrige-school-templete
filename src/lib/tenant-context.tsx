import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { QueryClient } from "@tanstack/react-query";

import type { TenantContext } from "./tenant.functions";
import { buildThemeCss, isTenantOverrideHost, PLATFORM_ROOT, type School } from "./tenant";
import { setTenantCookie } from "./tenant-switch";

type TenantStatus = "ready" | "switching" | "error";

type TenantState = TenantContext & {
  status: TenantStatus;
  switchTenant: (school: Pick<School, "id" | "slug" | "name" | "subdomain">, redirectTo?: string) => Promise<void>;
  clearTenant: (redirectTo?: string) => Promise<void>;
};

const TenantReactContext = createContext<TenantState | null>(null);

function currentHost() {
  if (typeof window === "undefined") return "";
  return window.location.hostname.toLowerCase();
}

function tenantUrl(school: Pick<School, "slug" | "subdomain">) {
  const slug = school.subdomain || school.slug;
  return `https://${slug}.${PLATFORM_ROOT}/`;
}

function applyRuntimeTheme(school: School | null) {
  if (typeof document === "undefined") return;
  const id = "bb-active-tenant-theme";
  const fontsId = "bb-active-tenant-fonts";
  const existing = document.getElementById(id);
  const existingFonts = document.getElementById(fontsId) as HTMLLinkElement | null;
  if (!school) {
    existing?.remove();
    existingFonts?.remove();
    document.title = "Brandbridge — The multi-tenant school platform";
    return;
  }
  const style = existing ?? document.createElement("style");
  style.id = id;
  style.textContent = buildThemeCss(school);
  if (!existing) document.head.appendChild(style);

  const heading = school.font_heading || "Cormorant Garamond";
  const body = school.font_body || "Inter";
  const families = Array.from(new Set([heading, body])).map(
    (f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:wght@400;500;600;700`,
  );
  const href = `https://fonts.googleapis.com/css2?${families.join("&")}&display=swap`;
  const link = existingFonts ?? document.createElement("link");
  link.id = fontsId;
  link.rel = "stylesheet";
  if (link.href !== href) link.href = href;
  if (!existingFonts) document.head.appendChild(link);

  document.title = school.meta_title || school.name;
}


export function TenantProvider({ initialTenant, queryClient, children }: { initialTenant: TenantContext; queryClient: QueryClient; children: ReactNode }) {
  const [tenant, setTenant] = useState<TenantContext>(initialTenant);
  const [status, setStatus] = useState<TenantStatus>(initialTenant.error ? "error" : "ready");
  const activeSwitchSlugRef = useRef<string | null>(null);

  const hardReloadTo = useCallback((slug: string | null, redirectTo: string) => {
    if (typeof window === "undefined") return;
    const origin = window.location.origin;
    const rawPath = redirectTo.startsWith("/") ? redirectTo : `/${redirectTo}`;
    const [pathOnly] = rawPath.split("?");
    const params = new URLSearchParams();
    if (slug) params.set("school", slug);
    else params.set("platform", "1");
    window.location.assign(`${origin}${pathOnly}?${params.toString()}`);
  }, []);

  const loadTenant = useCallback(async (rawSlug: string, redirectTo?: string) => {
    const slug = rawSlug.trim().toLowerCase();
    if (!slug) return;
    activeSwitchSlugRef.current = slug;
    setStatus("switching");
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      await setTenantCookie(slug);
      // Hard reload so every route loader and server-fn re-runs cleanly against the new
      // tenant. Avoids the router.invalidate + navigate race that was leaving the
      // switcher stuck on "Loading school…".
      hardReloadTo(slug, redirectTo ?? "/");
    } catch (err) {
      console.error("[tenant] switch failed", err);
      setTenant({ platform: false, school: null, host: currentHost(), error: "Unable to load this school." });
      setStatus("error");
      activeSwitchSlugRef.current = null;
    }
  }, [hardReloadTo, queryClient]);

  const switchTenant = useCallback(async (school: Pick<School, "id" | "slug" | "name" | "subdomain">, redirectTo = "/") => {
    const host = currentHost();
    if (!isTenantOverrideHost(host)) {
      window.location.assign(tenantUrl(school));
      return;
    }
    await loadTenant(school.slug, redirectTo);
  }, [loadTenant]);

  const clearTenant = useCallback(async (redirectTo = "/") => {
    activeSwitchSlugRef.current = "__clear__";
    setStatus("switching");
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      await setTenantCookie(null);
      hardReloadTo(null, redirectTo);
    } catch (err) {
      console.error("[tenant] clear failed", err);
      setStatus("error");
      activeSwitchSlugRef.current = null;
    }
  }, [hardReloadTo, queryClient]);

  useEffect(() => {
    if (activeSwitchSlugRef.current) return;
    setTenant(initialTenant);
    setStatus(initialTenant.error ? "error" : "ready");
    applyRuntimeTheme(initialTenant.school);
  }, [initialTenant]);

  useEffect(() => {
    applyRuntimeTheme(tenant.school);
    window.dispatchEvent(new CustomEvent("bb:tenant-changed", { detail: { schoolId: tenant.school?.id ?? null } }));
  }, [tenant.school]);

  const value = useMemo<TenantState>(() => ({ ...tenant, status, switchTenant, clearTenant }), [clearTenant, status, switchTenant, tenant]);

  return <TenantReactContext.Provider value={value}>{children}</TenantReactContext.Provider>;
}

const FALLBACK_TENANT: TenantState = {
  platform: true,
  school: null,
  host: null,
  error: null,
  status: "ready",
  switchTenant: async () => {},
  clearTenant: async () => {},
};

export function useTenantContext(): TenantState {
  const ctx = useContext(TenantReactContext);
  if (!ctx) {
    if (typeof window !== "undefined") {
      console.warn("[tenant] useTenantContext called outside TenantProvider — falling back to platform context");
    }
    return FALLBACK_TENANT;
  }
  return ctx;
}

export function TenantLoadingState() {
  return (
    <div className="pointer-events-none fixed inset-0 z-[90] bg-background/45 backdrop-blur-[1px] transition-opacity">
      <div className="absolute left-1/2 top-6 -translate-x-1/2 rounded-full bg-card/95 px-3 py-2 shadow-sm">
        <span className="block h-4 w-4 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
      </div>
    </div>
  );
}


export function TenantErrorState() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-serif text-4xl text-primary">Unable to load this school.</h1>
        <p className="mt-3 text-sm text-muted-foreground">Choose another school or return to Brandbridge.</p>
        <a href="/" className="mt-6 inline-flex rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground">
          Return home
        </a>
      </div>
    </div>
  );
}