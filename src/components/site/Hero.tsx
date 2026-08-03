import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, ChevronDown, Play } from "lucide-react";
import { useSchool } from "@/lib/school-hook";
import { ValidatedImage, validatedImageUrl } from "@/components/site/ValidatedImage";
import { buildHeroImages } from "@/lib/image-catalog";

/**
 * Full-screen homepage hero. Supports two modes controlled by the school's
 * `hero_mode` field:
 *   • "image" — rotating slider drawn from `hero_images[]`
 *   • "video" — looping muted background video from `hero_video_url`, with
 *     `hero_images[0]` used as poster/fallback.
 * Both share the same overlay, copy stack, and dual CTA layout.
 */
export function Hero() {
  const s = useSchool();
  const images = ((s.hero_images ?? []).filter(Boolean).length ? (s.hero_images ?? []).filter(Boolean) : buildHeroImages(s.slug, 5));
  const useVideo = s.hero_mode === "video" && Boolean(s.hero_video_url);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (useVideo || images.length < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % images.length), 6500);
    return () => window.clearInterval(id);
  }, [images.length, useVideo]);

  const eyebrow = [
    s.school_type === "primary" ? "Primary School" : s.school_type === "secondary" ? "Secondary School" : "Independent School",
    s.established_year ? `Est. ${s.established_year}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section className="relative isolate flex min-h-[calc(100dvh-4rem)] items-center overflow-hidden bg-primary text-primary-foreground md:min-h-[calc(100dvh-5rem)]">
      {/* Background layer */}
      <div className="absolute inset-0 -z-10">
        {useVideo ? (
          <video
            className="h-full w-full object-cover animate-fade-in-slow"
            src={s.hero_video_url ?? undefined}
            poster={validatedImageUrl(images[0], "hero")}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
          />
        ) : images.length > 0 ? (
          images.map((src, i) => (
            <ValidatedImage
              key={src + i}
              src={src}
              role="hero"
              alt=""
              loading={i === 0 ? "eager" : "lazy"}
              decoding="async"
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[1600ms] ease-out ${
                i === index ? "opacity-100 animate-kenburns" : "opacity-0"
              }`}
              aria-hidden
            />
          ))
        ) : (
          <ValidatedImage src={null} role="hero" alt="" className="h-full w-full" aria-hidden />
        )}
        <div className="absolute inset-0 hero-vignette" />
      </div>

      <div className="container-page relative py-24 md:py-32">
        {eyebrow && (
          <p className="mb-5 text-xs uppercase tracking-[0.4em] text-accent animate-fade-up" style={{ animationDelay: "80ms" }}>
            {eyebrow}
          </p>
        )}
        <h1
          className="max-w-4xl font-serif text-[clamp(2.75rem,7vw,5.5rem)] leading-[1.02] animate-fade-up"
          style={{ animationDelay: "160ms" }}
        >
          {s.name}
        </h1>
        {s.motto && (
          <p
            className="mt-6 max-w-2xl font-serif text-2xl italic text-accent md:text-3xl animate-fade-up"
            style={{ animationDelay: "260ms" }}
          >
            {s.motto}
          </p>
        )}
        {s.mission && (
          <p
            className="mt-5 max-w-2xl text-base leading-relaxed text-primary-foreground/85 md:text-lg animate-fade-up"
            style={{ animationDelay: "340ms" }}
          >
            {s.mission}
          </p>
        )}

        <div className="mt-10 flex flex-wrap gap-3 animate-fade-up" style={{ animationDelay: "440ms" }}>
          <Link
            to={(s.hero_cta_primary_href || "/admissions") as never}
            className="btn-shine group inline-flex items-center gap-2 rounded-sm bg-accent px-7 py-3.5 text-sm font-medium tracking-wide text-accent-foreground shadow-lg shadow-black/20 transition-transform hover:-translate-y-0.5"
          >
            {s.hero_cta_primary_label || "Apply Now"}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            to={(s.hero_cta_secondary_href || "/contact") as never}
            className="group inline-flex items-center gap-2 rounded-sm border border-accent/70 bg-primary/20 px-7 py-3.5 text-sm font-medium tracking-wide text-primary-foreground backdrop-blur-sm transition-colors hover:bg-accent/15"
          >
            <Play className="h-4 w-4 text-accent" />
            {s.hero_cta_secondary_label || "Book a Tour"}
          </Link>
        </div>

        <span className="mt-14 block gold-rule animate-fade-up" style={{ animationDelay: "560ms" }} />

        {/* Slider dots */}
        {!useVideo && images.length > 1 && (
          <div className="mt-10 flex gap-2" role="tablist" aria-label="Hero images">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Show slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-1 rounded-full transition-all ${
                  i === index ? "w-10 bg-accent" : "w-5 bg-primary-foreground/30 hover:bg-primary-foreground/60"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      <a
        href="#below-hero"
        aria-label="Scroll to content"
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 items-center gap-2 text-xs uppercase tracking-[0.3em] text-primary-foreground/60 transition-colors hover:text-accent sm:flex"
      >
        Explore
        <ChevronDown className="h-4 w-4 animate-bounce" />
      </a>
    </section>
  );
}
