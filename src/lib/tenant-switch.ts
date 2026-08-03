import { supabase } from "@/integrations/supabase/client";
import { setActiveTenantFn } from "@/lib/tenant-set.functions";
import { isTenantOverrideHost, PLATFORM_ROOT } from "@/lib/tenant";

const TENANT_COOKIE = "bb_tenant";
const IMPERSONATE_KEY = "bb_impersonate_school_v1";

/**
 * Persist a super-admin tenant override server-side (Partitioned; SameSite=None; Secure
 * so it survives cross-site iframe cookie partitioning in the preview) AND mirror
 * to the current document cookie as a client-visible signal.
 */
export async function setTenantCookie(slug: string | null) {
  try {
    await setActiveTenantFn({ data: { slug } });
  } catch (err) {
    console.error("[tenant] setActiveTenantFn failed", err);
  }
  // Best-effort client-side write too (works outside iframe / for non-partitioned browsers).
  if (typeof document !== "undefined") {
    if (slug) {
      document.cookie = `${TENANT_COOKIE}=${encodeURIComponent(slug)}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`;
    } else {
      document.cookie = `${TENANT_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
    }
  }
}

export function getTenantCookie(): string | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(/(?:^|;\s*)bb_tenant=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

export type ImpersonationState = { school_id: string; slug: string; name: string } | null;

export function setImpersonation(state: ImpersonationState) {
  if (typeof window === "undefined") return;
  if (state) window.localStorage.setItem(IMPERSONATE_KEY, JSON.stringify(state));
  else window.localStorage.removeItem(IMPERSONATE_KEY);
}

export function getImpersonation(): ImpersonationState {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(IMPERSONATE_KEY);
    return raw ? (JSON.parse(raw) as ImpersonationState) : null;
  } catch { return null; }
}

/** Switch the active tenant for the current super admin and log to audit. */
export async function switchTenant(school: { id: string; slug: string; name: string }, opts?: { impersonate?: boolean; action?: string }) {
  const oldSlug = getTenantCookie();
  console.info("[tenant] switch", { oldSlug, newSlug: school.slug, id: school.id, impersonate: !!opts?.impersonate });
  await setTenantCookie(school.slug);
  if (opts?.impersonate) {
    setImpersonation({ school_id: school.id, slug: school.slug, name: school.name });
  }
  try {
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      await supabase.from("audit_logs").insert({
        user_id: data.user.id,
        school_id: school.id,
        action: opts?.action ?? "tenant_switch",
        entity: "schools",
        entity_id: school.id,
        metadata: { slug: school.slug, impersonate: !!opts?.impersonate, old_slug: oldSlug },
      });
    }
  } catch (err) { console.warn("[tenant] audit insert failed", err); }
  console.info("[tenant] switch ready — reloading");
}

export async function clearImpersonation() {
  const state = getImpersonation();
  setImpersonation(null);
  await setTenantCookie(null);
  try {
    const { data } = await supabase.auth.getUser();
    if (data.user && state) {
      await supabase.from("audit_logs").insert({
        user_id: data.user.id,
        school_id: state.school_id,
        action: "impersonation_end",
        entity: "schools",
        entity_id: state.school_id,
      });
    }
  } catch { /* non-fatal */ }
}

/** Public site URL for a school (custom domain if configured, else brandbridge subdomain fallback). */
export function schoolPublicUrl(slug: string, customDomain?: string | null): string {
  if (customDomain) return `https://${customDomain}`;
  return `https://${slug}.brandbridgeweb.site`;
}

/** Platform home URL. Preview/dev hosts need an explicit platform flag so tenant override cookies cannot win. */
export function platformPublicUrl(locationLike?: Pick<Location, "hostname" | "origin">): string {
  if (typeof window === "undefined" && !locationLike) return `https://${PLATFORM_ROOT}/`;
  const loc = locationLike ?? window.location;
  const host = loc.hostname.toLowerCase();
  if (isTenantOverrideHost(host)) return `${loc.origin}/?platform=1`;
  return `https://${PLATFORM_ROOT}/`;
}
