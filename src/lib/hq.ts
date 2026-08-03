import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const HQ_LAST_PATH = "bb_hq_last_path_v1";
const HQ_DEFAULT = "/brandbridge";

export type HqSchool = {
  id: string;
  slug: string;
  name: string;
  short_name: string | null;
  subdomain: string | null;
  status: string;
};

/** Remember the last HQ page the super admin was on, so "Return to HQ" restores it. */
export function rememberHqPath(path: string) {
  if (typeof window === "undefined") return;
  if (!path.startsWith("/brandbridge")) return;
  try {
    window.localStorage.setItem(HQ_LAST_PATH, path);
  } catch {
    /* ignore */
  }
}

/** The HQ page to restore on return. Falls back to the HQ dashboard. */
export function lastHqPath(): string {
  if (typeof window === "undefined") return HQ_DEFAULT;
  try {
    const raw = window.localStorage.getItem(HQ_LAST_PATH);
    if (raw && raw.startsWith("/brandbridge")) return raw;
  } catch {
    /* ignore */
  }
  return HQ_DEFAULT;
}

/**
 * Whether the signed-in user is a platform super admin.
 * `null` while the check is still running.
 */
export function useIsSuperAdmin(): boolean | null {
  const [isSuper, setIsSuper] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    async function check() {
      const { data } = await supabase.auth.getUser();
      if (!mounted) return;
      if (!data.user) {
        setIsSuper(false);
        return;
      }
      const { data: role } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id)
        .eq("role", "super_admin")
        .maybeSingle();
      if (!mounted) return;
      setIsSuper(!!role);
    }
    check();
    const { data: sub } = supabase.auth.onAuthStateChange(() => check());
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return isSuper;
}

/** Schools available to switch between (super admin only). */
export function useHqSchools(enabled: boolean): HqSchool[] {
  const [schools, setSchools] = useState<HqSchool[]>([]);

  useEffect(() => {
    if (!enabled) {
      setSchools([]);
      return;
    }
    let mounted = true;
    supabase
      .from("schools")
      .select("id, slug, name, short_name, subdomain, status")
      .order("name")
      .then(({ data }) => {
        if (mounted) setSchools((data as HqSchool[]) ?? []);
      });
    return () => {
      mounted = false;
    };
  }, [enabled]);

  return schools;
}
