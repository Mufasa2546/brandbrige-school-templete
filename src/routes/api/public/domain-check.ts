import { createFileRoute } from "@tanstack/react-router";
import { resolveTenantContext } from "@/lib/tenant.server";

/**
 * Lightweight, public health probe used to prove that a hostname actually
 * reaches THIS application (and which tenant it resolves to).
 *
 * A custom domain can have valid DNS + SSL at the CDN edge and still never
 * reach the app (e.g. Cloudflare Error 1001 / 1016 when the hostname is not
 * connected to the deployment). Probing this endpoint is the only reliable
 * way to distinguish "SSL issued" from "domain is really serving the site".
 *
 * Returns no PII: only the marker, the host, and the resolved school slug.
 */
export const Route = createFileRoute("/api/public/domain-check")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const ctx = await resolveTenantContext();
          return Response.json(
            {
              marker: "brandbridge-domain-check",
              ok: true,
              host: ctx.host ?? null,
              platform: ctx.platform,
              school: ctx.school ? { id: ctx.school.id, slug: ctx.school.slug, name: ctx.school.name } : null,
              error: (ctx as { error?: string | null }).error ?? null,
            },
            { headers: { "Cache-Control": "no-store" } },
          );
        } catch (e) {
          return Response.json(
            { marker: "brandbridge-domain-check", ok: false, error: (e as Error).message },
            { status: 500, headers: { "Cache-Control": "no-store" } },
          );
        }
      },
    },
  },
});
