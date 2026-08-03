import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";
import { loadMyRoles, type AppRole } from "@/lib/portal";
import { DashboardHeader, QuickLink, SectionCard, StatCard } from "@/components/portal/DashboardKit";
import { Bus, CreditCard, FileText, Library, MessageSquare, Stethoscope, UserSquare2, Users } from "lucide-react";

export const Route = createFileRoute("/_authenticated/portal/staff")({
  component: StaffDashboard,
});

const ROLE_LABEL: Partial<Record<AppRole, string>> = {
  registrar: "Registrar",
  finance_officer: "Finance officer",
  accounts_clerk: "Accounts clerk",
  admissions_officer: "Admissions officer",
  librarian: "Librarian",
  sports_director: "Sports director",
  hostel_master: "Hostel master",
  clinic_nurse: "Clinic nurse",
  guidance_counsellor: "Guidance counsellor",
};

function StaffDashboard() {
  const s = useSchool();
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [counts, setCounts] = useState({ students: 0, staff: 0, parents: 0 });

  useEffect(() => {
    (async () => {
      setRoles(await loadMyRoles(s.id));
      const [students, staff, parents] = await Promise.all([
        supabase.from("students").select("id", { count: "exact", head: true }).eq("school_id", s.id),
        supabase.from("staff").select("id", { count: "exact", head: true }).eq("school_id", s.id),
        supabase.from("guardians").select("id", { count: "exact", head: true }).eq("school_id", s.id),
      ]);
      setCounts({ students: students.count ?? 0, staff: staff.count ?? 0, parents: parents.count ?? 0 });
    })();
  }, [s.id]);

  const roleLabels = roles.map((r) => ROLE_LABEL[r]).filter(Boolean).join(" · ") || "Staff";

  return (
    <div className="space-y-6">
      <DashboardHeader eyebrow="Staff portal" title="Staff hub" subtitle={roleLabels} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Students" value={counts.students} />
        <StatCard label="Staff" value={counts.staff} />
        <StatCard label="Guardians" value={counts.parents} />
      </div>

      <SectionCard title="Modules">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <QuickLink to="/portal/fees" label="Fees & billing" icon={CreditCard} description="Invoices and receipts" />
          <QuickLink to="/portal/library" label="Library" icon={Library} description="Catalogue & loans" />
          <QuickLink to="/portal/transport" label="Transport" icon={Bus} description="Routes and stops" />
          <QuickLink to="/portal/medical" label="Medical" icon={Stethoscope} description="Clinic log" />
          <QuickLink to="/portal/messages" label="Messages" icon={MessageSquare} description="Broadcasts" />
          <QuickLink to="/admin/students" label="Records" icon={UserSquare2} description="Student records" />
        </div>
      </SectionCard>

      <SectionCard title="Directory">
        <div className="grid gap-3 sm:grid-cols-2">
          <QuickLink to="/admin/students" label="Students" icon={Users} />
          <QuickLink to="/admin/staff" label="Teachers & staff" icon={UserSquare2} />
          <QuickLink to="/admin/parents" label="Parents" icon={Users} />
          <QuickLink to="/portal/messages" label="Announcements" icon={FileText} />
        </div>
      </SectionCard>
    </div>
  );
}
