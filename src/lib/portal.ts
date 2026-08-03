import { supabase } from "@/integrations/supabase/client";

export type AppRole =
  | "super_admin"
  | "school_admin"
  | "school_editor"
  | "principal"
  | "deputy_principal"
  | "registrar"
  | "finance_officer"
  | "accounts_clerk"
  | "admissions_officer"
  | "teacher"
  | "class_teacher"
  | "head_of_department"
  | "librarian"
  | "sports_director"
  | "hostel_master"
  | "clinic_nurse"
  | "guidance_counsellor"
  | "parent"
  | "student"
  | "alumni";

export const ADMIN_ROLES: AppRole[] = [
  "super_admin",
  "school_admin",
  "principal",
  "deputy_principal",
];

export const TEACHER_ROLES: AppRole[] = [
  "teacher",
  "class_teacher",
  "head_of_department",
];

export const STAFF_ROLES: AppRole[] = [
  "registrar",
  "finance_officer",
  "accounts_clerk",
  "admissions_officer",
  "librarian",
  "sports_director",
  "hostel_master",
  "clinic_nurse",
  "guidance_counsellor",
];

export async function loadMyRoles(schoolId?: string | null): Promise<AppRole[]> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return [];
  let query = supabase.from("user_roles").select("role").eq("user_id", u.user.id);
  if (schoolId) query = query.or(`school_id.is.null,school_id.eq.${schoolId}`);
  const { data } = await query;
  const real = (data ?? []).map((r: any) => r.role as AppRole);
  // Developer view-as override: only super_admin may impersonate a role for UI testing.
  // This is UI-only — RLS still applies with the real user identity.
  if (typeof window !== "undefined" && real.includes("super_admin")) {
    try {
      const raw = window.localStorage.getItem("bb_dev_view_as_v1");
      if (raw) {
        const va = JSON.parse(raw) as { role: AppRole } | null;
        if (va?.role) return [va.role];
      }
    } catch {
      /* ignore */
    }
  }
  return real;
}

export async function loadRealRoles(): Promise<AppRole[]> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return [];
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", u.user.id);
  return (data ?? []).map((r: any) => r.role as AppRole);
}

export function pickPortalHome(roles: AppRole[]): string {
  // Super admins always land in BrandBridge HQ, never inside a single school.
  if (roles.includes("super_admin")) return "/brandbridge";
  if (roles.some((r) => ADMIN_ROLES.includes(r) || r === "school_editor")) return "/admin";
  if (roles.some((r) => TEACHER_ROLES.includes(r))) return "/portal/teacher";
  if (roles.some((r) => STAFF_ROLES.includes(r))) return "/portal/staff";
  if (roles.includes("student")) return "/portal/student";
  if (roles.includes("parent")) return "/portal/parent";
  return "/portal";
}
