import { useSchool } from "@/lib/school-hook";
import { useCountUp } from "@/hooks/use-count-up";
import { useReveal } from "@/hooks/use-reveal";

type StatItem = { value: string; suffix?: string; label: string };

const FALLBACK: StatItem[] = [
  { value: "60", suffix: "+", label: "Years" },
  { value: "98", suffix: "%", label: "Pass rate" },
  { value: "1200", suffix: "", label: "Students" },
  { value: "80", suffix: "", label: "Teachers" },
  { value: "40", suffix: "+", label: "Clubs" },
  { value: "12", suffix: "", label: "Sports" },
];

function parseStats(raw: unknown): StatItem[] {
  if (!Array.isArray(raw) || raw.length === 0) return FALLBACK;
  const out: StatItem[] = [];
  for (const r of raw) {
    if (!r || typeof r !== "object") continue;
    const rec = r as Record<string, unknown>;
    const value = String(rec.value ?? "");
    if (!value) continue;
    out.push({
      value,
      suffix: typeof rec.suffix === "string" ? rec.suffix : "",
      label: String(rec.label ?? ""),
    });
  }
  return out.length ? out : FALLBACK;
}

/** Animated statistics band. Counts up when scrolled into view. */
export function Stats() {
  const s = useSchool();
  const items = parseStats(s.stats);
  const { ref, inView } = useReveal<HTMLDivElement>();

  return (
    <section
      id="below-hero"
      ref={ref}
      className={`relative -mt-px border-y border-accent/25 bg-primary py-14 text-primary-foreground md:py-16 reveal ${
        inView ? "reveal-in" : ""
      }`}
    >
      <div className="container-page">
        <div
          className="grid gap-8 sm:grid-cols-3 lg:grid-cols-6"
          style={{ gridAutoRows: "1fr" }}
        >
          {items.map((item, i) => (
            <StatCell key={item.label + i} item={item} active={inView} delay={i * 90} />
          ))}
        </div>
      </div>
    </section>
  );
}

function StatCell({ item, active, delay }: { item: StatItem; active: boolean; delay: number }) {
  const numeric = Number(item.value.replace(/[^0-9.-]/g, ""));
  const isNumeric = Number.isFinite(numeric) && numeric > 0;
  const count = useCountUp(isNumeric ? Math.round(numeric) : 0, active);
  const display = isNumeric ? count.toLocaleString() : item.value;

  return (
    <div
      className="relative flex flex-col items-start border-l border-accent/25 pl-6 first:border-l-0 first:pl-0 sm:first:border-l-0 lg:first:border-l-0 animate-fade-up"
      style={{ animationDelay: `${delay}ms`, animationPlayState: active ? "running" : "paused" }}
    >
      <p className="font-serif text-5xl leading-none text-accent md:text-6xl">
        {display}
        {item.suffix && <span className="ml-0.5 text-accent/90">{item.suffix}</span>}
      </p>
      <p className="mt-3 text-xs uppercase tracking-[0.28em] text-primary-foreground/70">{item.label}</p>
    </div>
  );
}
