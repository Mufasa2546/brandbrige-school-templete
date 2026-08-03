import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchoolOptional, useTenantContext } from "@/lib/school-hook";
import { ChevronDown, Building2 } from "lucide-react";

type SchoolOpt = { id: string; slug: string; subdomain: string | null; name: string };

/** Super-admin-only tenant switcher. Changes the active tenant and resets app state. */
export function SchoolSwitcher({ className = "" }: { className?: string }) {
  const current = useSchoolOptional();
  const tenant = useTenantContext();
  const [isSuper, setIsSuper] = useState(false);
  const [schools, setSchools] = useState<SchoolOpt[]>([]);
  const [open, setOpen] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function refresh() {
      const { data } = await supabase.auth.getUser();
      if (!mounted) return;
      if (!data.user) { setIsSuper(false); setSchools([]); return; }
      const { data: r } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id)
        .eq("role", "super_admin")
        .maybeSingle();
      if (!mounted || !r) { setIsSuper(false); return; }
      setIsSuper(true);
      const { data: list } = await supabase
        .from("schools")
        .select("id, slug, subdomain, name")
        .eq("status", "active")
        .order("name");
      if (!mounted) return;
      setSchools((list as SchoolOpt[]) ?? []);
    }
    refresh();
    const onTenantChange = () => refresh();
    window.addEventListener("bb:tenant-changed", onTenantChange);
    const { data: sub } = supabase.auth.onAuthStateChange(() => refresh());
    return () => { mounted = false; window.removeEventListener("bb:tenant-changed", onTenantChange); sub.subscription.unsubscribe(); };
  }, []);

  if (!isSuper) return null;

  async function pick(sc: SchoolOpt) {
    setSwitchingId(sc.id);
    try {
      await tenant.switchTenant(sc, "/");
      setOpen(false);
    } finally {
      setSwitchingId(null);
    }
  }

  async function clearOverride() {
    setSwitchingId("clear");
    try {
      await tenant.clearTenant();
      setOpen(false);
    } finally {
      setSwitchingId(null);
    }
  }

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-sm border border-amber-500/50 bg-amber-500/5 px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-amber-900 hover:bg-amber-500/10"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <Building2 className="h-3.5 w-3.5" />
        <span className="max-w-[8rem] truncate">{current?.short_name ?? current?.name ?? "Select school"}</span>
        <ChevronDown className="h-3 w-3" />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-1 max-h-80 w-72 overflow-y-auto rounded-sm border border-border bg-card shadow-lg">
          <p className="border-b border-border bg-parchment/60 px-3 py-2 text-[10px] uppercase tracking-widest text-muted-foreground">
            Switch tenant (super admin)
          </p>
          {schools.length === 0 ? (
            <p className="px-3 py-2 text-xs text-muted-foreground">No schools available.</p>
          ) : (
            schools.map((sc) => (
              <button
                key={sc.id}
                onClick={() => pick(sc)}
                disabled={Boolean(switchingId)}
                className={`block w-full truncate px-3 py-2 text-left text-sm hover:bg-muted ${
                  sc.id === current?.id ? "bg-muted font-medium text-primary" : ""
                }`}
              >
                {switchingId === sc.id ? "Switching…" : sc.name}
                <span className="ml-2 text-xs text-muted-foreground">/{sc.slug}</span>
              </button>
            ))
          )}
          <button
            onClick={clearOverride}
            disabled={Boolean(switchingId)}
            className="block w-full border-t border-border px-3 py-2 text-left text-xs text-muted-foreground hover:bg-muted"
          >
            {switchingId === "clear" ? "Resetting…" : "Reset to Brandbridge"}
          </button>
        </div>
      )}
    </div>
  );
}
