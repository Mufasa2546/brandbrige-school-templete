import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Bell, Building2, ChevronDown, ChevronRight, LogOut, Plus, ShieldCheck, User } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { useSchoolOptional, useTenantContext } from "@/lib/school-hook";
import { lastHqPath, useHqSchools, useIsSuperAdmin, type HqSchool } from "@/lib/hq";
import { isTenantOverrideHost, PLATFORM_ROOT } from "@/lib/tenant";

/**
 * Persistent super-admin context bar shown on top of every school dashboard.
 * Shows "BrandBridge HQ → School Name", a Return to HQ button, a Switch School
 * dropdown, notifications and the profile menu. Renders nothing for school
 * administrators — they must never see HQ navigation.
 */
export function HqContextBar({ area = "Dashboard" }: { area?: string }) {
  const isSuper = useIsSuperAdmin();
  const school = useSchoolOptional();
  const tenant = useTenantContext();
  const navigate = useNavigate();
  const schools = useHqSchools(isSuper === true);
  const [openSwitch, setOpenSwitch] = useState(false);
  const [openProfile, setOpenProfile] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  if (!isSuper) return null;

  const schoolName = school?.name ?? "No school selected";

  function goHq(path: string) {
    setBusy("hq");
    const host = typeof window === "undefined" ? "" : window.location.hostname;
    if (!school) {
      navigate({ to: path as never });
      setBusy(null);
      return;
    }
    if (isTenantOverrideHost(host)) {
      void tenant.clearTenant(path);
    } else {
      window.location.assign(`https://${PLATFORM_ROOT}${path}`);
    }
  }

  async function pickSchool(s: HqSchool) {
    setBusy(s.id);
    setOpenSwitch(false);
    await tenant.switchTenant(s, "/admin");
    setBusy(null);
  }

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  }

  return (
    <div className="sticky top-0 z-40 border-b border-primary/20 bg-primary text-primary-foreground">
      <div className="mx-auto flex w-full max-w-[1600px] flex-wrap items-center gap-2 px-3 py-2 sm:gap-3 sm:px-4">
        <button
          onClick={() => goHq(lastHqPath())}
          disabled={busy === "hq"}
          className="flex min-h-9 shrink-0 items-center gap-1.5 rounded-sm bg-primary-foreground/10 px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] hover:bg-primary-foreground/20 disabled:opacity-60"
          title="Return to BrandBridge HQ"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{busy === "hq" ? "Returning…" : "← Return to HQ"}</span>
          <span className="sm:hidden">HQ</span>
        </button>

        <p className="flex min-w-0 flex-1 items-center gap-1.5 text-xs">
          <span className="hidden shrink-0 opacity-80 sm:inline">BrandBridge HQ</span>
          <ChevronRight className="hidden h-3 w-3 shrink-0 opacity-70 sm:inline" />
          <span className="truncate font-medium">{schoolName}</span>
          <span className="hidden shrink-0 opacity-60 lg:inline">· {area}</span>
        </p>

        <div className="relative shrink-0">
          <button
            onClick={() => { setOpenSwitch((v) => !v); setOpenProfile(false); }}
            className="flex min-h-9 items-center gap-1.5 rounded-sm border border-primary-foreground/30 px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] hover:bg-primary-foreground/10"
            aria-haspopup="listbox"
            aria-expanded={openSwitch}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Switch school</span>
            <ChevronDown className="h-3 w-3" />
          </button>
          {openSwitch && (
            <div className="absolute right-0 z-50 mt-1 max-h-80 w-72 overflow-y-auto rounded-sm border border-border bg-card text-foreground shadow-lg">
              <p className="border-b border-border px-3 py-2 text-[10px] uppercase tracking-widest text-muted-foreground">
                Current school
              </p>
              {schools.length === 0 ? (
                <p className="px-3 py-2 text-xs text-muted-foreground">No schools yet.</p>
              ) : (
                schools.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => pickSchool(s)}
                    disabled={Boolean(busy)}
                    className={`block w-full truncate px-3 py-2 text-left text-sm hover:bg-muted ${
                      s.id === school?.id ? "bg-muted font-medium text-primary" : ""
                    }`}
                  >
                    {busy === s.id ? "Switching…" : s.name}
                    <span className="ml-2 text-xs text-muted-foreground">/{s.slug}</span>
                  </button>
                ))
              )}
              <button
                onClick={() => { setOpenSwitch(false); goHq("/brandbridge/new"); }}
                className="flex w-full items-center gap-2 border-t border-border px-3 py-2 text-left text-xs font-medium text-accent hover:bg-muted"
              >
                <Plus className="h-3.5 w-3.5" /> Create new school
              </button>
            </div>
          )}
        </div>

        <button
          onClick={() => goHq("/brandbridge/leads")}
          className="flex min-h-9 min-w-9 items-center justify-center rounded-sm hover:bg-primary-foreground/10"
          aria-label="Notifications"
          title="Demo requests & notifications"
        >
          <Bell className="h-4 w-4" />
        </button>

        <div className="relative shrink-0">
          <button
            onClick={() => { setOpenProfile((v) => !v); setOpenSwitch(false); }}
            className="flex min-h-9 min-w-9 items-center justify-center rounded-sm hover:bg-primary-foreground/10"
            aria-label="Account"
            aria-expanded={openProfile}
          >
            <User className="h-4 w-4" />
          </button>
          {openProfile && (
            <div className="absolute right-0 z-50 mt-1 w-56 rounded-sm border border-border bg-card text-foreground shadow-lg">
              <p className="border-b border-border px-3 py-2 text-[10px] uppercase tracking-widest text-muted-foreground">
                Super administrator
              </p>
              <button onClick={() => goHq("/brandbridge/profile")} className="block w-full px-3 py-2 text-left text-sm hover:bg-muted">
                Profile
              </button>
              <button onClick={() => goHq("/brandbridge/platform-settings")} className="block w-full px-3 py-2 text-left text-sm hover:bg-muted">
                Platform settings
              </button>
              <button onClick={signOut} className="flex w-full items-center gap-2 border-t border-border px-3 py-2 text-left text-sm text-muted-foreground hover:bg-muted">
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
