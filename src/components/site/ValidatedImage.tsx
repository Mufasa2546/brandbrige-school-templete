import { useEffect, useMemo, useState, type ImgHTMLAttributes } from "react";
import { getFallbackImageUrl, getLogoUrl, type ImageRole } from "@/lib/image-catalog";
import { cn } from "@/lib/utils";

type ValidatedImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src?: string | null;
  role?: ImageRole;
  tenantName?: string;
  primaryColor?: string;
  accentColor?: string;
};

export function validatedImageUrl(src: string | null | undefined, role: ImageRole = "gallery") {
  const fallback = getFallbackImageUrl(role);
  const chosen = src && src.trim() ? src.trim() : fallback;
  return `/api/public/image?role=${encodeURIComponent(role)}&url=${encodeURIComponent(chosen)}`;
}

export function ValidatedImage({ src, role = "gallery", tenantName, primaryColor, accentColor, alt, className, onError, ...props }: ValidatedImageProps) {
  const [cacheBust, setCacheBust] = useState(() => (typeof window === "undefined" ? "" : localStorage.getItem("bb_image_cache_bust") ?? ""));
  const fallback = useMemo(() => role === "logos" && tenantName ? getLogoUrl(tenantName, primaryColor, accentColor) : getFallbackImageUrl(role), [accentColor, primaryColor, role, tenantName]);
  const guarded = useMemo(() => `${validatedImageUrl(src || fallback, role)}${cacheBust ? `&v=${encodeURIComponent(cacheBust)}` : ""}`, [cacheBust, fallback, role, src]);
  const fallbackGuarded = useMemo(() => `${validatedImageUrl(fallback, role)}${cacheBust ? `&v=${encodeURIComponent(cacheBust)}` : ""}`, [cacheBust, fallback, role]);
  const [current, setCurrent] = useState(guarded);

  useEffect(() => {
    setCurrent(guarded);
  }, [guarded]);

  useEffect(() => {
    const refresh = (event: Event) => setCacheBust(String((event as CustomEvent).detail ?? Date.now()));
    window.addEventListener("bb:image-cache-refresh", refresh);
    return () => window.removeEventListener("bb:image-cache-refresh", refresh);
  }, []);

  return (
    <img
      {...props}
      src={current}
      alt={alt ?? ""}
      className={cn("object-cover", className)}
      onError={(event) => {
        if (current !== fallbackGuarded) setCurrent(fallbackGuarded);
        onError?.(event);
      }}
    />
  );
}