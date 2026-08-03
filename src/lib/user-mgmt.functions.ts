import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// ---------- Public activation (no auth required) ----------

const norm = (v: string | null | undefined) => (v ?? "").trim().toLowerCase();

export const activateStudent = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        school_id: z.string().uuid(),
        admission_number: z.string().min(1),
        email: z.string().email(),
        password: z.string().min(8),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: student, error } = await supabaseAdmin
      .from("students")
      .select("id, school_id, first_name, last_name, admission_number, user_id, email, classes:classes(name)")
      .eq("school_id", data.school_id)
      .eq("admission_number", data.admission_number)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!student) throw new Error("Student record not found. Please contact the school administration.");
    if (student.user_id) throw new Error("This student record already has an account. Please sign in.");

    // If admin pre-registered an email, require it to match
    if (student.email && norm(student.email) !== norm(data.email)) {
      throw new Error("Information does not match school records.");
    }

    const { data: created, error: cErr } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: `${student.first_name} ${student.last_name}`, student_id: student.id },
    });
    if (cErr || !created.user) throw new Error(cErr?.message ?? "Failed to create account");

    const uid = created.user.id;
    const { error: uErr } = await supabaseAdmin
      .from("students")
      .update({ user_id: uid, email: data.email })
      .eq("id", student.id);
    if (uErr) throw new Error(uErr.message);

    await supabaseAdmin.from("user_roles").insert({ user_id: uid, role: "student", school_id: student.school_id });

    return { ok: true, name: `${student.first_name} ${student.last_name}` };
  });

export const activateParent = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        school_id: z.string().uuid(),
        admission_number: z.string().min(1),
        contact: z.string().min(3), // email or phone
        email: z.string().email(),
        password: z.string().min(8),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: student, error: sErr } = await supabaseAdmin
      .from("students")
      .select("id, school_id, first_name, last_name")
      .eq("school_id", data.school_id)
      .eq("admission_number", data.admission_number)
      .maybeSingle();
    if (sErr) throw new Error(sErr.message);
    if (!student) throw new Error("Student record not found. Please contact the school administration.");

    const { data: guardians, error: gErr } = await supabaseAdmin
      .from("guardians")
      .select("id, parent_user_id, email, phone, full_name")
      .eq("student_id", student.id);
    if (gErr) throw new Error(gErr.message);

    const contact = norm(data.contact);
    const match = (guardians ?? []).find(
      (g) => (g.email && norm(g.email) === contact) || (g.phone && norm(g.phone) === contact),
    );
    if (!match) throw new Error("Information does not match school records.");
    if (match.parent_user_id) throw new Error("A parent account already exists for this record. Please sign in.");

    const { data: created, error: cErr } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: match.full_name ?? "Parent" },
    });
    if (cErr || !created.user) throw new Error(cErr?.message ?? "Failed to create account");

    const uid = created.user.id;
    const { error: uErr } = await supabaseAdmin
      .from("guardians")
      .update({ parent_user_id: uid, email: match.email ?? data.email })
      .eq("id", match.id);
    if (uErr) throw new Error(uErr.message);

    await supabaseAdmin.from("user_roles").insert({ user_id: uid, role: "parent", school_id: student.school_id });
    return { ok: true, name: match.full_name ?? "Parent", student: `${student.first_name} ${student.last_name}` };
  });

// ---------- Admin-only user creation ----------

async function assertSchoolAdmin(supabase: any, userId: string, schoolId: string) {
  const { data, error } = await supabase.rpc("can_manage_school", { _user_id: userId, _school_id: schoolId });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: not a school administrator.");
}

export const adminCreateTeacher = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        school_id: z.string().uuid(),
        employee_number: z.string().min(1),
        full_name: z.string().min(1),
        email: z.string().email(),
        phone: z.string().optional(),
        department_id: z.string().uuid().optional().nullable(),
        role_title: z.string().optional(),
        temp_password: z.string().min(8),
        role: z.enum(["teacher", "class_teacher", "head_of_department"]).default("teacher"),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertSchoolAdmin(context.supabase, context.userId, data.school_id);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.temp_password,
      email_confirm: true,
      user_metadata: { full_name: data.full_name },
    });
    if (error || !created.user) throw new Error(error?.message ?? "Failed to create account");
    const uid = created.user.id;

    await supabaseAdmin.from("staff").insert({
      school_id: data.school_id,
      user_id: uid,
      name: data.full_name,
      email: data.email,
      phone: data.phone,
      employee_number: data.employee_number,
      role_title: data.role_title ?? "Teacher",
      department_id: data.department_id ?? null,
      staff_type: "teacher",
    });
    await supabaseAdmin.from("user_roles").insert({ user_id: uid, role: data.role, school_id: data.school_id });
    return { ok: true, user_id: uid };
  });

export const adminCreateStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        school_id: z.string().uuid(),
        employee_number: z.string().min(1),
        full_name: z.string().min(1),
        email: z.string().email(),
        phone: z.string().optional(),
        department_id: z.string().uuid().optional().nullable(),
        role_title: z.string().optional(),
        temp_password: z.string().min(8),
        role: z.enum([
          "school_admin",
          "school_editor",
          "principal",
          "deputy_principal",
          "registrar",
          "finance_officer",
          "accounts_clerk",
          "admissions_officer",
          "librarian",
          "sports_director",
          "hostel_master",
          "clinic_nurse",
          "guidance_counsellor",
        ]),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertSchoolAdmin(context.supabase, context.userId, data.school_id);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.temp_password,
      email_confirm: true,
      user_metadata: { full_name: data.full_name },
    });
    if (error || !created.user) throw new Error(error?.message ?? "Failed to create account");
    const uid = created.user.id;

    await supabaseAdmin.from("staff").insert({
      school_id: data.school_id,
      user_id: uid,
      name: data.full_name,
      email: data.email,
      phone: data.phone,
      employee_number: data.employee_number,
      role_title: data.role_title ?? "Staff",
      department_id: data.department_id ?? null,
      staff_type: "staff",
    });
    await supabaseAdmin.from("user_roles").insert({ user_id: uid, role: data.role, school_id: data.school_id });
    return { ok: true, user_id: uid };
  });
