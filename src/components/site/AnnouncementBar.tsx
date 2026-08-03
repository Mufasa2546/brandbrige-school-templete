import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Megaphone, X } from "lucide-react";
import { useSchoolOptional } from "@/lib/school-hook";

/**
 * Slim top-of-page announcement bar. Rendered only when the current tenant
 * has `announcement_enabled = true` and provides text. Dismissal is
 * remembered per-message in sessionStorage so it reappears when the school
 * changes the text.
 */
export function AnnouncementBar() {
  const s = useSchoolOptional();
  const enabled = Boolean(s?.announcement_enabled && s?.announcement_text);
  const key = enabled && s ? `bb-ann:${s.id}:${s.announcement_text}` : "";
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    try {
      setDismissed(sessionStorage.getItem(key) === "1");
    } catch {
      /* ignore */
    }
  }, [enabled, key]);

  if (!enabled || dismissed || !s) return null;

  const dismiss = () => {
    try {
      sessionStorage.setItem(key, "1");
    } catch {
      /* ignore */
    }
    setDismissed(true);
  };

  const Inner = (
    <span className="flex min-w-0 items-center gap-2">
      <Megaphone className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden />
      <span className="truncate">{s.announcement_text}</span>
      {s.announcement_link && (
        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-accent transition-transform group-hover:translate-x-0.5" aria-hidden />
      )}
    </span>
  );

  return (
    <div className="relative z-50 bg-primary text-primary-foreground animate-slide-down">
      <div className="container-page flex h-9 items-center justify-between gap-4 text-xs sm:text-[13px]">
        {s.announcement_link ? (
          <Link
            to={s.announcement_link as never}
            className="group flex min-w-0 flex-1 items-center gap-2 tracking-wide text-primary-foreground/95 hover:text-accent"
          >
            {Inner}
          </Link>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-2 tracking-wide">{Inner}</div>
        )}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss announcement"
          className="grid h-6 w-6 shrink-0 place-items-center rounded-sm text-primary-foreground/70 transition-colors hover:bg-primary-foreground/10 hover:text-accent"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
