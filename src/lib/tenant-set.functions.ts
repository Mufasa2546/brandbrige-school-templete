import { createServerFn } from "@tanstack/react-start";
import { setCookie, deleteCookie } from "@tanstack/react-start/server";
import { z } from "zod";

/**
 * Set the active tenant cookie server-side.
 * MUST be a server-set cookie because the preview iframe is a cross-site
 * context — document.cookie writes are dropped by browsers that partition
 * third-party cookies. A Set-Cookie response with Partitioned + SameSite=None
 * + Secure survives partitioning.
 */
export const setActiveTenantFn = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ slug: z.string().min(1).max(120).nullable() }).parse(input))
  .handler(async ({ data }) => {
    if (data.slug === null) {
      setCookie("bb_tenant", "", {
        path: "/",
        maxAge: 0,
        sameSite: "none",
        secure: true,
        httpOnly: false,
        partitioned: true,
      } as Parameters<typeof setCookie>[2]);
      deleteCookie("bb_tenant", { path: "/" });
      return { ok: true, cleared: true };
    }
    setCookie("bb_tenant", data.slug, {
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
      sameSite: "none",
      secure: true,
      httpOnly: false,
      partitioned: true,
    } as Parameters<typeof setCookie>[2]);
    return { ok: true, slug: data.slug };
  });
