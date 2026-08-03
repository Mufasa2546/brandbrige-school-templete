import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/brandbridge/billing")({
  component: HqBillingPage,
});

type SchoolRow = { id: string; name: string; slug: string; status: string; subscription_tier: string; created_at: string };
type Plan = { tier: string; name: string; price_monthly: number | null };

function HqBillingPage() {
  const [schools, setSchools] = useState<SchoolRow[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function load() {
    const [{ data: s }, { data: p }] = await Promise.all([
      supabase.from("schools").select("id, name, slug, status, subscription_tier, created_at").order("name"),
      supabase.from("subscription_plans").select("tier, name, price_monthly").order("price_monthly"),
    ]);
    setSchools((s as SchoolRow[]) ?? []);
    setPlans((p as Plan[]) ?? []);
  }

  useEffect(() => { load(); }, []);

  const priceFor = (tier: string) => plans.find((p) => p.tier === tier)?.price_monthly ?? 0;
  const mrr = schools.filter((s) => s.status === "active").reduce((sum, s) => sum + Number(priceFor(s.subscription_tier) ?? 0), 0);

  async function changeTier(school: SchoolRow, tier: string) {
    setBusy(school.id);
    const { error } = await supabase.from("schools").update({ subscription_tier: tier as never }).eq("id", school.id);
    setBusy(null);
    setNotice(error ? error.message : `${school.name} moved to ${tier}.`);
    if (!error) load();
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-accent">Commercial</p>
        <h1 className="mt-1 font-serif text-3xl text-primary">Billing &amp; subscriptions</h1>
        <p className="mt-2 text-sm text-muted-foreground">Plan assignment and recurring revenue across all tenants.</p>
      </header>

      {notice && <p className="rounded-sm border border-border bg-card px-4 py-2 text-sm">{notice}</p>}

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Active schools" value={String(schools.filter((s) => s.status === "active").length)} />
        <Stat label="Total schools" value={String(schools.length)} />
        <Stat label="Estimated MRR" value={`$${mrr.toFixed(2)}`} />
      </div>

      <div className="overflow-x-auto rounded-sm border border-border bg-card">
        <table className="w-full min-w-[680px] text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase tracking-widest text-muted-foreground">
            <tr>
              <th className="px-4 py-3">School</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Plan</th>
              <th className="px-4 py-3">Monthly</th>
            </tr>
          </thead>
          <tbody>
            {schools.map((s) => (
              <tr key={s.id} className="border-t border-border">
                <td className="px-4 py-3">{s.name}</td>
                <td className="px-4 py-3 text-muted-foreground">{s.status}</td>
                <td className="px-4 py-3">
                  <select
                    value={s.subscription_tier}
                    disabled={busy === s.id}
                    onChange={(e) => changeTier(s, e.target.value)}
                    className="rounded-sm border border-input bg-background px-2 py-1 text-sm"
                  >
                    {(plans.length ? plans.map((p) => p.tier) : ["bronze", "silver", "gold", "enterprise"]).map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3 text-muted-foreground">${Number(priceFor(s.subscription_tier) ?? 0).toFixed(2)}</td>
              </tr>
            ))}
            {schools.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-muted-foreground">No schools yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-sm border border-border bg-card p-4">
      <p className="text-xs uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="mt-1 font-serif text-2xl text-primary">{value}</p>
    </div>
  );
}
