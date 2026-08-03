import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/platform-asset/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = (params as { _splat?: string })._splat ?? "";
        if (!path || path.includes("..")) return new Response("Not found", { status: 404 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from("platform-assets").download(path);
        if (error || !data) return new Response("Not found", { status: 404 });
        const contentType = data.type || "application/octet-stream";
        const buf = await data.arrayBuffer();
        return new Response(buf, {
          headers: {
            "content-type": contentType,
            "cache-control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
