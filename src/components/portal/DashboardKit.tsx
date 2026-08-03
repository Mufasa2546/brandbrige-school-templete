import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";

export function StatCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="crest-frame rounded-sm bg-card p-6">
      <p className="text-xs uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="mt-2 font-serif text-4xl text-primary">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function QuickLink({ to, label, icon: Icon, description }: { to: string; label: string; icon: LucideIcon; description?: string }) {
  return (
    <Link
      to={to}
      className="group flex items-start gap-3 rounded-sm border border-border bg-card p-4 transition-all hover:border-accent hover:shadow-sm"
    >
      <span className="rounded-sm bg-primary/10 p-2 text-primary group-hover:bg-primary group-hover:text-primary-foreground">
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <p className="font-medium text-primary">{label}</p>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
    </Link>
  );
}

export function DashboardHeader({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <p className="text-xs uppercase tracking-[0.3em] text-secondary">{eyebrow}</p>
      <h1 className="mt-2 font-serif text-3xl text-primary md:text-4xl">{title}</h1>
      <span className="my-4 block gold-rule" />
      {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

export function SectionCard({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-sm border border-border bg-card p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-serif text-xl text-primary">{title}</h2>
        {action}
      </div>
      <span className="mb-4 block gold-rule" />
      {children}
    </section>
  );
}
