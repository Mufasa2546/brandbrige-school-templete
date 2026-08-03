import { createFileRoute } from "@tanstack/react-router";
import { getFallbackImageUrl, type ImageRole } from "@/lib/image-catalog";

const SUPPORTED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/svg+xml",
  "image/x-icon",
  "image/vnd.microsoft.icon",
]);

export const Route = createFileRoute("/api/public/image")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const requestUrl = new URL(request.url);
        const role = (requestUrl.searchParams.get("role") || "gallery") as ImageRole;
        const rawUrl = requestUrl.searchParams.get("url") || getFallbackImageUrl(role);
        const fallbackUrl = getFallbackImageUrl(role);

        const target = safeUrl(rawUrl, requestUrl) ?? safeUrl(fallbackUrl, requestUrl);
        const fallback = safeUrl(fallbackUrl, requestUrl);

        if (target && await isValidImage(target)) return Response.redirect(target.toString(), 302);
        if (fallback && await isValidImage(fallback)) return Response.redirect(fallback.toString(), 302);

        return new Response(fallbackSvg(), {
          headers: {
            "content-type": "image/svg+xml; charset=utf-8",
            "cache-control": "public, max-age=3600",
          },
        });
      },
    },
  },
});

function safeUrl(raw: string, requestUrl: URL): URL | null {
  try {
    const url = raw.startsWith("/") ? new URL(raw, requestUrl.origin) : new URL(raw);
    if (url.protocol === "http:" && url.host !== requestUrl.host) return null;
    if (url.protocol !== "https:" && url.host !== requestUrl.host) return null;
    if (url.pathname.startsWith("/api/public/image")) return null;
    if (isPrivateHost(url.hostname)) return null;
    return url;
  } catch {
    return null;
  }
}

function isPrivateHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h === "localhost" || h === "0.0.0.0" || h.startsWith("127.") || h.startsWith("10.") || h.startsWith("192.168.") || /^172\.(1[6-9]|2\d|3[0-1])\./.test(h);
}

async function isValidImage(url: URL): Promise<boolean> {
  if (isClearlyInvalid(url.toString())) return false;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5500);
  try {
    const head = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      signal: controller.signal,
      headers: { accept: "image/avif,image/webp,image/png,image/jpeg,image/svg+xml,image/*;q=0.8" },
    });
    if (isGoodImageResponse(head)) return true;
  } catch {
    // Some providers reject HEAD; fall through to a small GET probe.
  } finally {
    clearTimeout(timeout);
  }

  const probe = new AbortController();
  const probeTimeout = setTimeout(() => probe.abort(), 5500);
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: probe.signal,
      headers: { accept: "image/avif,image/webp,image/png,image/jpeg,image/svg+xml,image/*;q=0.8", range: "bytes=0-2047" },
    });
    return isGoodImageResponse(res);
  } catch {
    return false;
  } finally {
    clearTimeout(probeTimeout);
  }
}

function isGoodImageResponse(res: Response): boolean {
  if (!(res.status >= 200 && res.status < 300) && res.status !== 206) return false;
  const type = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!SUPPORTED_IMAGE_TYPES.has(type)) return false;
  const len = Number(res.headers.get("content-length") || "1");
  return !Number.isFinite(len) || len > 0;
}

function isClearlyInvalid(url: string): boolean {
  const u = url.toLowerCase();
  return !u.trim() || u.includes("placeholder") || u.includes("placehold.co") || u.includes("via.placeholder") || u.includes("demo.brandbridge.local") || u.includes("undefined") || u.includes("null");
}

function fallbackSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#0b2340"/><stop offset="1" stop-color="#c8a24b"/></linearGradient></defs><rect width="1200" height="800" fill="url(#g)"/><circle cx="920" cy="180" r="140" fill="#ffffff" opacity="0.14"/><path d="M120 610c160-150 280-190 420-120 120 60 240 36 390-90 80-66 128-78 190-50v250H120z" fill="#fff" opacity="0.18"/></svg>`;
}