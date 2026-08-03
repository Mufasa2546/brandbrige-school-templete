import type { ReactNode } from "react";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { AnnouncementBar } from "./AnnouncementBar";
import { ValidatedImage } from "./ValidatedImage";
import { useSchoolOptional } from "@/lib/school-hook";

export function SiteShell({ children }: { children: ReactNode }) {
  const school = useSchoolOptional();
  const suspended = school?.status === "suspended";
  return (
    <div className="flex min-h-dvh flex-col">
      {suspended && (
        <div className="bg-amber-500 px-4 py-2 text-center text-xs font-medium uppercase tracking-[0.2em] text-amber-950">
          This school website is currently suspended. Contact the administrator for details.
        </div>
      )}
      <AnnouncementBar />
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}

export function PageHero({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
  return (
    <section className="relative overflow-hidden bg-primary text-primary-foreground">
      <ValidatedImage src={null} role="background" alt="" className="absolute inset-0 h-full w-full opacity-25 mix-blend-luminosity" aria-hidden />
      <div className="absolute inset-0 opacity-30 hero-vignette" />
      <div className="container-page relative py-20 md:py-28">
        {eyebrow && <p className="mb-3 text-xs uppercase tracking-[0.3em] text-accent animate-fade-up">{eyebrow}</p>}
        <h1 className="max-w-3xl font-serif text-4xl leading-tight md:text-6xl animate-fade-up" style={{ animationDelay: "120ms" }}>
          {title}
        </h1>
        {description && (
          <p className="mt-4 max-w-2xl text-lg text-primary-foreground/80 animate-fade-up" style={{ animationDelay: "220ms" }}>
            {description}
          </p>
        )}
        <span className="mt-6 block gold-rule animate-fade-up" style={{ animationDelay: "320ms" }} />
      </div>
    </section>
  );
}
