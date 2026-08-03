import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { resolveTenantContext } from "@/lib/tenant.server";

const STATIC_PATHS = ["/", "/about", "/academics", "/admissions", "/leadership", "/staff", "/gallery", "/news", "/events", "/contact"];
const PLATFORM_PATHS = ["/", "/portals", "/privacy", "/terms"];

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        // Absolute, per-domain URLs: every connected custom domain / subdomain
        // gets a sitemap that points at itself.
        const reqUrl = new URL(request.url);
        const proto = request.headers.get("x-forwarded-proto") ?? (reqUrl.hostname === "localhost" ? "http" : "https");
        const host = request.headers.get("host") ?? reqUrl.host;
        const BASE_URL = `${proto}://${host}`;

        // Reuse the exact same host-based tenant resolution the site uses.
        const ctx = await resolveTenantContext();
        const schoolId = ctx.school?.id ?? null;

        let news: Array<{ slug: string }> = [];
        if (schoolId) {
          const key = process.env.SUPABASE_PUBLISHABLE_KEY!;
          const supabase = createClient<Database>(process.env.SUPABASE_URL!, key, {
            auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
            global: {
              fetch: (i, init) => {
                const h = new Headers(init?.headers);
                if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
                h.set("apikey", key);
                return fetch(i, { ...init, headers: h });
              },
            },
          });
          news = (await supabase.from("news").select("slug").eq("school_id", schoolId).eq("published", true)).data ?? [];
        }

        const paths = schoolId ? STATIC_PATHS : PLATFORM_PATHS;
        const urls = [
          ...paths.map((p) => `<url><loc>${BASE_URL}${p}</loc><changefreq>weekly</changefreq></url>`),
          ...news.map((n) => `<url><loc>${BASE_URL}/news/${n.slug}</loc><changefreq>monthly</changefreq></url>`),
        ];
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
        return new Response(xml, { headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" } });
      },
    },
  },
});
