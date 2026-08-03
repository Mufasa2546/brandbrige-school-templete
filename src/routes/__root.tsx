import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { resolveTenant } from "@/lib/tenant.functions";
import { buildThemeCss, type School } from "@/lib/tenant";
import { ImpersonationBanner } from "@/components/site/ImpersonationBanner";
import { getLogoUrl } from "@/lib/image-catalog";
import { TenantErrorState, TenantLoadingState, TenantProvider, useTenantContext } from "@/lib/tenant-context";
import { RouteProgress } from "@/components/ui/route-progress";


function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-serif text-3xl text-foreground">This page didn't load</h1>
        <p className="mt-3 text-sm text-muted-foreground">Something went wrong on our end. You can try refreshing or head back home.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button onClick={() => { router.invalidate(); reset(); }} className="rounded-sm bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:brightness-110">Try again</button>
          <a href="/" className="rounded-sm border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted">Go home</a>
        </div>
      </div>
    </div>
  );
}

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-accent">Error 404</p>
        <h1 className="mt-2 font-serif text-6xl text-primary">Page not found</h1>
        <p className="mt-3 text-sm text-muted-foreground">The page you're looking for doesn't exist.</p>
        <a href="/" className="mt-6 inline-block rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground">Return home</a>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: async () => await resolveTenant(),
  head: (ctx) => {
    const data = ctx.loaderData as
      | { platform?: boolean; school?: School | null; platformBrand?: { font_heading: string | null; font_body: string | null; favicon_url: string | null; meta_title: string | null; meta_description: string | null; logo_url?: string | null } | null }
      | undefined;
    const school = data?.school ?? null;
    const platform = !!data?.platform;
    const brand = data?.platformBrand ?? null;
    const title = platform
      ? (brand?.meta_title || "Brandbridge — The multi-tenant school platform")
      : school?.meta_title || school?.name || "Brandbridge School Platform";
    const description = platform
      ? (brand?.meta_description || "Launch beautiful, secure school websites and full management systems. One codebase, unlimited schools, isolated data.")
      : school?.meta_description || school?.mission || "A modern school website powered by Brandbridge.";
    const heading = platform
      ? (brand?.font_heading || "Cormorant Garamond")
      : (school?.font_heading || "Cormorant Garamond");
    const body = platform
      ? (brand?.font_body || "Inter")
      : (school?.font_body || "Inter");
    const favicon = platform
      ? (brand?.favicon_url || "/favicon.ico")
      : (school?.favicon_url ?? getLogoUrl(school?.name ?? "Brandbridge"));
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: platform ? "Brandbridge" : (school?.name ?? "Brandbridge") },
        { name: "twitter:card", content: "summary_large_image" },
        ...(school?.meta_keywords ? [{ name: "keywords", content: school.meta_keywords }] : []),
      ],
      links: [
        { rel: "stylesheet", href: appCss },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
        {
          rel: "stylesheet",
          href: `https://fonts.googleapis.com/css2?${Array.from(new Set([
            heading,
            "Libre Baskerville",
            body,
          ])).map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400`).join("&")}&display=swap`,
        },
        { rel: "icon", href: favicon, type: favicon.endsWith(".svg") ? "image/svg+xml" : undefined as never },
      ],
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function ThemeStyle() {
  const router = useRouter();
  const match = router.state.matches.find((m) => m.routeId === "__root__");
  const data = match?.loaderData as { school?: School | null; platform?: boolean; platformBrand?: { font_heading: string | null; font_body: string | null; primary_color: string | null; accent_color: string | null } | null } | undefined;
  const school = data?.school ?? null;
  if (school) return <style dangerouslySetInnerHTML={{ __html: buildThemeCss(school) }} />;
  const brand = data?.platformBrand ?? null;
  if (!brand) return null;
  const heading = brand.font_heading || "Cormorant Garamond";
  const body = brand.font_body || "Inter";
  const css = `:root{
    --font-heading:"${heading}", "Libre Baskerville", Georgia, serif;
    --font-body:"${body}", ui-sans-serif, system-ui, sans-serif;
    ${brand.primary_color ? `--brand-primary:${brand.primary_color};` : ""}
    ${brand.accent_color ? `--brand-accent:${brand.accent_color};` : ""}
  }`;
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        <ThemeStyle />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const initialTenant = Route.useLoaderData();
  return (
    <QueryClientProvider client={queryClient}>
      <TenantProvider initialTenant={initialTenant} queryClient={queryClient}>
        <TenantApp />
      </TenantProvider>
    </QueryClientProvider>
  );
}

function TenantApp() {
  const tenant = useTenantContext();
  if (tenant.status === "error" || tenant.error) return <TenantErrorState />;
  const key = tenant.school?.id ?? "platform";
  return (
    <div key={key}>
      <RouteProgress />
      {tenant.status === "switching" && <TenantLoadingState />}
      <ImpersonationBanner />
      <Outlet />
    </div>
  );
}

