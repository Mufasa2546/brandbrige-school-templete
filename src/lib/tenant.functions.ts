import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { PLATFORM_HOSTS, PLATFORM_ROOT, type School } from "./tenant";
import { findTenantBySlug, resolveTenantContext } from "./tenant.server";

export type PlatformBrand = {
  font_heading: string | null;
  font_body: string | null;
  primary_color: string | null;
  accent_color: string | null;
  favicon_url: string | null;
  logo_url: string | null;
  meta_title: string | null;
  meta_description: string | null;
};

export type TenantContext = {
  /** True when the current host is the Brandbridge platform host (apex/www). */
  platform: boolean;
  /** Resolved school for tenant hosts; null on the platform host. */
  school: School | null;
  /** Host we resolved from. */
  host: string | null;
  /** Tenant resolution error, shown instead of crashing. */
  error?: string | null;
  /** Global platform branding (fonts/colors/favicon) for platform-context pages. */
  platformBrand?: PlatformBrand | null;
};

/**
 * Resolve which school this request belongs to. Strict hostname-based:
 *   1. Platform host (brandbridgeweb.site + www) → platform landing, no tenant.
 *   2. Tenant subdomain `<slug>.brandbridgeweb.site` → schools.subdomain / slug lookup.
 *   3. Custom domain lookup via school_domains.
 *   4. Preview/development hosts may use ?school= or bb_tenant for super-admin switching.
 *   5. Anything else (unknown host) → platform landing.
 *
 * Cookies and `?school=` only load tenants on preview/development hosts.
 * Production platform hosts remain platform-only; production tenant hosts resolve by subdomain/domain.
 */
export const resolveTenant = createServerFn({ method: "GET" }).handler(async (): Promise<TenantContext> => resolveTenantContext());

export const getTenantBySlug = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ slug: z.string().min(1).max(120) }).parse(input))
  .handler(async ({ data }): Promise<School | null> => findTenantBySlug(data.slug));

export { PLATFORM_ROOT, PLATFORM_HOSTS };
