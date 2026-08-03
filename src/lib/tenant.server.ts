import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import {
  extractTenantSubdomain,
  isPlatformHost,
  isTenantOverrideHost,
  type School,
} from "./tenant";

function serverPublicClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Backend configuration is missing.");
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

function cookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";").map((part) => part.trim());
  for (const part of parts) {
    const [key, ...rest] = part.split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

function normalizeSlug(value: string | null | undefined): string | null {
  const slug = value?.trim().toLowerCase() ?? "";
  if (!/^[a-z0-9][a-z0-9-]{0,119}$/.test(slug)) return null;
  return slug;
}

export async function findTenantBySlug(slugOrSubdomain: string): Promise<School | null> {
  const slug = normalizeSlug(slugOrSubdomain);
  if (!slug) return null;

  const supabase = serverPublicClient();
  const bySubdomain = await supabase
    .from("schools")
    .select("*")
    .eq("subdomain", slug)
    .eq("status", "active")
    .maybeSingle();
  if (bySubdomain.data) return bySubdomain.data;

  const bySlug = await supabase
    .from("schools")
    .select("*")
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();
  return bySlug.data ?? null;
}

async function fetchPlatformBrand() {
  const supabase = serverPublicClient();
  const { data } = await supabase
    .from("platform_settings")
    .select("font_heading,font_body,primary_color,accent_color,favicon_url,logo_url,meta_title,meta_description")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data ?? null) as {
    font_heading: string | null; font_body: string | null;
    primary_color: string | null; accent_color: string | null;
    favicon_url: string | null; logo_url: string | null;
    meta_title: string | null; meta_description: string | null;
  } | null;
}

async function withPlatformBrand<T extends { platform: boolean }>(ctx: T) {
  if (!ctx.platform) return ctx;
  try {
    const platformBrand = await fetchPlatformBrand();
    return { ...ctx, platformBrand };
  } catch {
    return ctx;
  }
}

export async function resolveTenantContext() {
  const req = getRequest();
  const supabase = serverPublicClient();

  const host = req?.headers.get("host")?.toLowerCase() ?? "";
  const bareHost = host.replace(/:\d+$/, "");
  const url = req ? new URL(req.url) : null;

  if (isTenantOverrideHost(bareHost)) {
    const explicitSlug = normalizeSlug(url?.searchParams.get("school"));
    if (explicitSlug) {
      const school = await findTenantBySlug(explicitSlug);
      if (school) return { platform: false, school, host: bareHost };
      return { platform: false, school: null, host: bareHost, error: "Unable to load this school." };
    }
    if (url?.searchParams.get("platform") === "1") return withPlatformBrand({ platform: true, school: null, host: bareHost });

    // On tenant-override hosts (Lovable preview / apex admin surface), default to the
    // platform. A tenant is only entered via an explicit ?school=slug in the URL —
    // the bb_tenant cookie is intentionally ignored here so opening the preview lands
    // on the Brandbridge platform rather than the last-selected school.
    return withPlatformBrand({ platform: true, school: null, host: bareHost });
  }

  if (isPlatformHost(bareHost)) return withPlatformBrand({ platform: true, school: null, host: bareHost });

  const sub = extractTenantSubdomain(bareHost);
  if (sub) {
    const school = await findTenantBySlug(sub);
    if (school) return { platform: false, school, host: bareHost };
    return { platform: false, school: null, host: bareHost, error: "Unable to load this school." };
  }

  if (bareHost) {
    // school_domains is not publicly readable (it holds DNS verification tokens);
    // resolve_domain_school only returns the school id for an active school.
    const { data: schoolId } = await supabase.rpc("resolve_domain_school", { _domain: bareHost });
    if (schoolId) {
      const { data: school } = await supabase
        .from("schools")
        .select("*")
        .eq("id", schoolId as string)
        .eq("status", "active")
        .maybeSingle();
      if (school) return { platform: false, school, host: bareHost };
      return { platform: false, school: null, host: bareHost, error: "Unable to load this school." };
    }
  }

  return withPlatformBrand({ platform: true, school: null, host: bareHost });
}