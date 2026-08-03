import type { Tables } from "@/integrations/supabase/types";

export type School = Tables<"schools">;

export const DEFAULT_SCHOOL_SLUG = "riverside";

/** The Brandbridge platform host (apex + www). Anything else is a tenant. */
export const PLATFORM_ROOT = "brandbridgeweb.site";
export const PLATFORM_HOSTS = new Set<string>([
  PLATFORM_ROOT,
  `www.${PLATFORM_ROOT}`,
]);

export function isPlatformHost(host: string | null | undefined): boolean {
  if (!host) return false;
  const bare = host.toLowerCase().replace(/:\d+$/, "");
  return PLATFORM_HOSTS.has(bare);
}

/** Client-side tenant overrides are only allowed in local/dev preview hosts. */
export function isTenantOverrideHost(host: string | null | undefined): boolean {
  if (!host) return false;
  const bare = host.toLowerCase().replace(/:\d+$/, "");
  return (
    bare === "localhost" ||
    bare === "127.0.0.1" ||
    bare.endsWith(".localhost") ||
    bare.endsWith(".lovable.app") ||
    bare.includes("lovableproject.com")
  );
}

/**
 * Extract a school subdomain from a host under the platform root.
 * Returns null if it's the platform host itself, a preview/dev host, or a custom domain.
 */
export function extractTenantSubdomain(host: string | null | undefined): string | null {
  if (!host) return null;
  const bare = host.toLowerCase().replace(/:\d+$/, "");
  if (PLATFORM_HOSTS.has(bare)) return null;
  const suffix = `.${PLATFORM_ROOT}`;
  if (!bare.endsWith(suffix)) return null;
  const sub = bare.slice(0, -suffix.length);
  if (!sub || sub.includes(".")) return null;
  return sub;
}

/** Reserved subdomains that must never be assigned to a tenant. */
export const RESERVED_SUBDOMAINS = new Set<string>([
  "www", "app", "api", "admin", "mail", "auth", "static", "cdn",
  "docs", "support", "status", "brandbridge", "console", "dashboard",
  "billing", "pay", "portal", "assets", "cdn2", "help", "id",
]);

/** Convert a hex color like "#0b2340" to an oklch() string. */
export function hexToOklch(hex: string): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "oklch(0.2 0.05 260)";
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  // Rough sRGB -> OKLab -> OKLCH
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const R = lin(r), G = lin(g), B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B2 = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.sqrt(A * A + B2 * B2);
  let H = (Math.atan2(B2, A) * 180) / Math.PI;
  if (H < 0) H += 360;
  return `oklch(${L.toFixed(3)} ${C.toFixed(3)} ${H.toFixed(1)})`;
}

/** Emit the per-tenant CSS variables that override the defaults from styles.css. */
export function buildThemeCss(school: Partial<School> & Pick<School, "primary_color" | "secondary_color" | "accent_color" | "font_heading" | "font_body">): string {
  const primary = hexToOklch(school.primary_color);
  const secondary = hexToOklch(school.secondary_color);
  const accent = hexToOklch(school.accent_color);
  const heading = school.font_heading || "Cormorant Garamond";
  const body = school.font_body || "Inter";
  const buttonFont = (school as { button_font?: string | null }).button_font || body;
  const success = (school as { color_success?: string | null }).color_success ?? null;
  const warning = (school as { color_warning?: string | null }).color_warning ?? null;
  const danger = (school as { color_danger?: string | null }).color_danger ?? null;
  const bg = (school as { color_background?: string | null }).color_background ?? null;
  const text = (school as { color_text?: string | null }).color_text ?? null;
  const lines: string[] = [
    `--brand-primary:${school.primary_color};`,
    `--brand-secondary:${school.secondary_color};`,
    `--brand-accent:${school.accent_color};`,
    `--primary:${primary};`,
    `--secondary:${secondary};`,
    `--accent:${accent};`,
    `--ring:${accent};`,
    `--font-heading:"${heading}", "Libre Baskerville", Georgia, serif;`,
    `--font-body:"${body}", ui-sans-serif, system-ui, sans-serif;`,
    `--font-button:"${buttonFont}", ui-sans-serif, system-ui, sans-serif;`,
  ];
  if (success) lines.push(`--brand-success:${success};`, `--success:${hexToOklch(success)};`);
  if (warning) lines.push(`--brand-warning:${warning};`, `--warning:${hexToOklch(warning)};`);
  if (danger) lines.push(`--brand-danger:${danger};`, `--destructive:${hexToOklch(danger)};`);
  if (bg) lines.push(`--brand-background:${bg};`, `--background:${hexToOklch(bg)};`);
  if (text) lines.push(`--brand-text:${text};`, `--foreground:${hexToOklch(text)};`);
  return `:root{${lines.join("")}}`;
}
