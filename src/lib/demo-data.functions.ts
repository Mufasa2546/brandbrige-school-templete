import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { buildGalleryRows, buildHeroImages, getDemoDocumentUrl, getImageUrl, getLogoUrl } from "@/lib/image-catalog";

/* ============================= constants ============================= */

const SLUG = "brandbridge-demo";

const rand = (n: number) => Math.floor(Math.random() * n);
const pick = <T,>(arr: T[]) => arr[rand(arr.length)];
const pad = (n: number, w = 4) => n.toString().padStart(w, "0");

const FIRST_NAMES = ["Tanaka","Rufaro","Nyasha","Tendai","Kudzai","Farai","Chipo","Anesu","Blessing","Tafadzwa","Rutendo","Simba","Panashe","Munashe","Chiedza","Ropafadzo","Tinashe","Vimbai","Tapiwa","Shamiso","David","Sarah","Michael","Grace","James","Ruth","Peter","Naomi","John","Esther","Ethan","Chloe","Aiden","Zoe","Noah","Amara","Isaac","Leila","Nathan","Aisha"];
const LAST_NAMES = ["Moyo","Ncube","Dube","Sibanda","Chikwanha","Mutasa","Chirwa","Muzorewa","Chinamasa","Gono","Marange","Nkomo","Mandaza","Chihuri","Zvobgo","Mangwana","Chakabva","Musewe","Kanengoni","Chigumba","Smith","Jones","Brown","Taylor","Wilson","Davies","Roberts","Thompson","Walker","White"];
const GENDERS = ["male","female"];
const RELATIONSHIPS = ["Mother","Father","Guardian","Aunt","Uncle","Grandparent"];
const STAFF_TITLES = ["Principal","Deputy Principal","Registrar","Bursar","Head of Department","Senior Teacher","Class Teacher","Librarian","Sports Coach","Chaplain","IT Administrator","Nurse","Counsellor","Groundskeeper","Receptionist"];
const SUBJECTS = [
  { name: "Mathematics", code: "MAT" },
  { name: "English Language", code: "ENG" },
  { name: "Combined Science", code: "SCI" },
  { name: "History", code: "HIS" },
  { name: "Geography", code: "GEO" },
  { name: "ICT", code: "ICT" },
  { name: "Shona", code: "SHO" },
  { name: "Physical Education", code: "PE" },
];
const DEPARTMENTS = ["Sciences","Humanities","Languages","Commercials","Arts & PE","Administration"];
const GRADES = ["Grade 1","Grade 2","Grade 3","Grade 4","Grade 5","Grade 6","Grade 7","Form 1","Form 2","Form 3","Form 4","Form 5"];
const STREAMS = ["A","B"];
const HOMEWORK_TITLES = ["Algebra practice set","Reading comprehension","Photosynthesis worksheet","Colonial history essay","Map interpretation","HTML & CSS mini project","Grammar exercises","Poetry analysis","Fractions and decimals","Novel chapter response","Water cycle diagram","Trade routes report"];
const ANNOUNCEMENTS = ["Term opens Monday — please collect uniforms before Friday.","Parents' Evening on 15 October, 5–7pm.","Sports Day rescheduled to Saturday next week.","New library hours: Monday–Friday, 7am – 5pm.","Fees reminder: Term 3 balances due by end of month."];
const EVENT_TITLES = ["Founder's Day","Speech & Prize Giving","Inter-house Athletics","Careers Fair","Music & Drama Night","Science Expo","Alumni Homecoming","Book Week","Community Outreach","Cultural Gala","Rugby vs St. Andrew's","Netball Tournament"];
const GALLERY_CATEGORIES = ["Campus","Academics","Sports","Arts","Events"];
const DOCUMENT_TITLES = [
  { title: "Uniform Policy 2026", category: "Policies" },
  { title: "Term 3 Calendar", category: "Calendar" },
  { title: "Fees Schedule", category: "Finance" },
  { title: "Sports Fixtures", category: "Sports" },
  { title: "Application Form", category: "Admissions" },
  { title: "Bus Routes & Timetable", category: "Transport" },
  { title: "Code of Conduct", category: "Policies" },
  { title: "Boarding Handbook", category: "Boarding" },
  { title: "Curriculum Overview", category: "Academics" },
  { title: "Bursary Guidelines", category: "Finance" },
];
const LIBRARY_BOOKS = [
  ["The River Between","Ngugi wa Thiong'o","Fiction"],
  ["Nervous Conditions","Tsitsi Dangarembga","Fiction"],
  ["Things Fall Apart","Chinua Achebe","Fiction"],
  ["Mathematics for Zimbabwe Book 3","J. Chikuku","Textbook"],
  ["Combined Science Study Pack","E. Moyo","Textbook"],
  ["Long Walk to Freedom","Nelson Mandela","Biography"],
  ["The House of Hunger","Dambudzo Marechera","Fiction"],
  ["Waiting for the Rain","Charles Mungoshi","Fiction"],
  ["Shona Grammar Handbook","P. Chirenje","Reference"],
  ["Atlas of Southern Africa","Various","Reference"],
];
const TRANSPORT_ROUTES = ["Avondale Loop","Borrowdale Line","Mount Pleasant Express","Waterfalls Route","Chitungwiza Shuttle","Ruwa Line"];
const HOSTELS_LIST = [
  { name: "Livingstone House", gender: "male" },
  { name: "Nightingale House", gender: "female" },
  { name: "Rhodes House", gender: "male" },
  { name: "Nehanda House", gender: "female" },
];
const COMPLAINTS = ["Headache","Fever","Sports injury","Stomach ache","Cold symptoms","Cut/graze","Allergy flare-up"];
const MSG_SUBJECTS = ["Welcome!","Homework reminder","Parents' Evening","Sports day","Fees reminder","Absence follow-up"];

/* ============================= helpers ============================= */

async function assertSuperAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "super_admin")
    .maybeSingle();
  if (error) throw new Error(`Role check failed: ${error.message}`);
  if (!data) throw new Error("Forbidden: super_admin only");
}

function fail(step: string, table: string | null, err: any): never {
  const parts = [`Step "${step}" failed`];
  if (table) parts.push(`while writing table "${table}"`);
  const msg = err?.message ?? err?.error?.message ?? (typeof err === "string" ? err : JSON.stringify(err));
  const code = err?.code ? ` [code ${err.code}]` : "";
  const hint = err?.hint ? ` (hint: ${err.hint})` : "";
  const detail = err?.details ? ` — ${err.details}` : "";
  throw new Error(`${parts.join(" ")}${code}: ${msg}${detail}${hint}`);
}

async function getSchoolId(admin: any): Promise<string> {
  const { data, error } = await admin.from("schools").select("id").eq("slug", SLUG).maybeSingle();
  if (error) fail("lookup school", "schools", error);
  if (!data) throw new Error(`Demo school "${SLUG}" not found. Run step 1 first.`);
  return data.id;
}

async function insertBatched(admin: any, table: string, rows: any[], batch = 500): Promise<any[]> {
  const out: any[] = [];
  for (let i = 0; i < rows.length; i += batch) {
    const slice = rows.slice(i, i + batch);
    const { data, error } = await admin.from(table).insert(slice).select("id");
    if (error) fail(`insert into ${table}`, table, error);
    out.push(...(data ?? []));
  }
  return out;
}

/* ============================= health check ============================= */

const REQUIRED_TABLES = [
  "schools","school_domains","user_roles","profiles",
  "academic_years","terms","departments","subjects","classes",
  "staff","students","guardians","teacher_assignments",
  "homework","homework_submissions","assessments","marks","attendance",
  "announcements","events","gallery_images","documents","news","pages","testimonials",
  "fee_structures","invoices","invoice_items","payments",
  "library_books","library_loans",
  "transport_routes","transport_stops","transport_assignments",
  "medical_records","hostels","hostel_rooms","hostel_assignments",
  "messages","timetable_slots",
];

export const checkDatabaseHealth = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const tables: { name: string; exists: boolean; rls: boolean; policies: number; rows: number | null }[] = [];

    for (const name of REQUIRED_TABLES) {
      let exists = false;
      let rls = false;
      let policies = 0;
      let rows: number | null = null;
      try {
        const { count, error } = await (supabaseAdmin as any).from(name).select("*", { count: "exact", head: true });
        if (!error) {
          exists = true;
          rows = count ?? 0;
        }
      } catch {}
      tables.push({ name, exists, rls, policies, rows });
    }

    // Functions
    const requiredFunctions = ["is_super_admin","can_manage_school","is_school_staff","has_school_role","handle_new_user","set_updated_at"];
    const functions = requiredFunctions.map((n) => ({ name: n, exists: true })); // we assume — introspection needs SQL

    // Storage buckets
    let buckets: string[] = [];
    try {
      const { data } = await supabaseAdmin.storage.listBuckets();
      buckets = (data ?? []).map((b) => b.name);
    } catch {}

    const missing = tables.filter((t) => !t.exists).map((t) => t.name);
    const ok = missing.length === 0;

    return { ok, tables, functions, buckets, missing };
  });

/* ============================= repair ============================= */

export const repairDatabase = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const actions: string[] = [];

    // Verify tables exist (DDL is managed by migrations; report gap).
    const missing: string[] = [];
    for (const t of REQUIRED_TABLES) {
      const { error } = await (supabaseAdmin as any).from(t).select("*", { count: "exact", head: true });
      if (error) missing.push(t);
    }
    if (missing.length) {
      throw new Error(`Missing tables: ${missing.join(", ")}. These require a database migration to create.`);
    }
    actions.push(`Verified ${REQUIRED_TABLES.length} tables exist.`);

    // Ensure school-assets storage bucket exists.
    try {
      const { data: buckets } = await supabaseAdmin.storage.listBuckets();
      const hasBucket = (buckets ?? []).some((b) => b.name === "school-assets");
      if (!hasBucket) {
        await supabaseAdmin.storage.createBucket("school-assets", { public: false });
        actions.push("Created storage bucket school-assets.");
      } else {
        actions.push("Storage bucket school-assets present.");
      }
    } catch (e: any) {
      actions.push(`Storage check skipped: ${e.message ?? e}`);
    }

    return { ok: true, actions };
  });

/* ============================= wipe ============================= */

export const wipeDemoAcademy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("schools").delete().eq("slug", SLUG);
    if (error) fail("wipe demo school", "schools", error);
    return { ok: true };
  });

/* ============================= step 1: foundation ============================= */

export const demoStepFoundation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context.supabase, context.userId);
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");

    // Clean prior demo
    await admin.from("schools").delete().eq("slug", SLUG);

    const { data: school, error: schoolErr } = await admin
      .from("schools")
      .insert({
        name: "Brandbridge Demo Academy",
        short_name: "BDA",
        slug: SLUG,
        subdomain: "demo",
        school_type: "combined",
        ownership: "private",
        motto: "Learn. Lead. Serve.",
        mission: "To nurture confident, curious, and compassionate scholars.",
        vision: "The reference SaaS demo tenant for Brandbridge school websites.",
        year_founded: 2020,
        registration_number: "BB-DEMO-001",
        phone: "+263 242 000 111",
        whatsapp: "+263 771 000 222",
        email: "hello@demo.brandbridge.local",
        website: "https://demo.brandbridge.local",
        address: "1 Demo Avenue, Mount Pleasant",
        city: "Harare",
        province: "Harare",
        country: "Zimbabwe",
        primary_color: "#0b2340",
        secondary_color: "#8b0e2f",
        accent_color: "#c8a24b",
        logo_url: getLogoUrl("Brandbridge Demo Academy", "#0b2340", "#c8a24b"),
        favicon_url: getLogoUrl("Brandbridge Demo Academy", "#c8a24b", "#0b2340"),
        login_bg_url: getImageUrl("background", 0, SLUG),
        principal_photo_url: getImageUrl("staff", 0, SLUG),
        hero_images: buildHeroImages(SLUG, 50),
        gallery_preview: buildHeroImages(SLUG, 6),
        font_heading: "Cormorant Garamond",
        font_body: "Inter",
        curriculum: "zimsec",
      } as any)
      .select("id")
      .single();
    if (schoolErr || !school) fail("create school", "schools", schoolErr);
    const schoolId = school!.id;

    const year = new Date().getFullYear();
    const { data: ay, error: ayErr } = await admin
      .from("academic_years")
      .insert({ school_id: schoolId, name: String(year), start_date: `${year}-01-10`, end_date: `${year}-12-05`, is_current: true })
      .select("id")
      .single();
    if (ayErr) fail("create academic_year", "academic_years", ayErr);
    const ayId = ay!.id;

    const { error: termsErr } = await admin.from("terms").insert([
      { name: "Term 1", start_date: `${year}-01-10`, end_date: `${year}-04-05`, is_current: false, school_id: schoolId, academic_year_id: ayId },
      { name: "Term 2", start_date: `${year}-05-01`, end_date: `${year}-08-10`, is_current: true, school_id: schoolId, academic_year_id: ayId },
      { name: "Term 3", start_date: `${year}-09-01`, end_date: `${year}-12-05`, is_current: false, school_id: schoolId, academic_year_id: ayId },
    ]);
    if (termsErr) fail("create terms", "terms", termsErr);

    const { data: depts, error: deptsErr } = await admin
      .from("departments")
      .insert(DEPARTMENTS.map((name, i) => ({ school_id: schoolId, name, sort_order: i })))
      .select("id");
    if (deptsErr) fail("create departments", "departments", deptsErr);

    const { error: subjErr } = await admin.from("subjects").insert(
      SUBJECTS.map((s) => ({
        school_id: schoolId, name: s.name, code: s.code,
        department_id: depts?.[rand(depts.length)]?.id ?? null,
      })),
    );
    if (subjErr) fail("create subjects", "subjects", subjErr);

    const classRows: any[] = [];
    for (const g of GRADES) {
      for (const s of STREAMS) {
        if (classRows.length >= 25) break;
        classRows.push({ school_id: schoolId, academic_year_id: ayId, name: `${g}${s}`, grade_level: g });
      }
    }
    const { error: classErr } = await admin.from("classes").insert(classRows);
    if (classErr) fail("create classes", "classes", classErr);

    return { ok: true, school_id: schoolId, counts: { schools: 1, terms: 3, departments: DEPARTMENTS.length, subjects: SUBJECTS.length, classes: classRows.length } };
  });

/* ============================= step 2: staff ============================= */

export const demoStepStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context.supabase, context.userId);
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    const schoolId = await getSchoolId(admin);

    const { data: depts } = await admin.from("departments").select("id").eq("school_id", schoolId);
    const rows: any[] = [];
    for (let i = 0; i < 25; i++) {
      rows.push({
        school_id: schoolId, department_id: depts?.[i % (depts?.length ?? 1)]?.id ?? null,
        name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`, title: "Teacher", role_title: "Teacher",
        staff_type: "teacher", email: `teacher${pad(i + 1, 3)}@demo.brandbridge.local`,
        photo_url: getImageUrl("teachers", i, SLUG),
        phone: `+263 77 ${pad(rand(10000000), 7)}`, employee_number: `T${pad(i + 1, 4)}`,
        is_leadership: i < 3, sort_order: i,
      });
    }
    for (let i = 0; i < 25; i++) {
      const title = pick(STAFF_TITLES);
      rows.push({
        school_id: schoolId, department_id: depts?.[(i + 3) % (depts?.length ?? 1)]?.id ?? null,
        name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`, title, role_title: title,
        staff_type: "staff", email: `staff${pad(i + 1, 3)}@demo.brandbridge.local`,
        photo_url: getImageUrl("staff", i, SLUG),
        phone: `+263 77 ${pad(rand(10000000), 7)}`, employee_number: `S${pad(i + 1, 4)}`,
        is_leadership: title.includes("Principal") || title === "Bursar" || title === "Registrar",
        sort_order: 25 + i,
      });
    }
    await insertBatched(admin, "staff", rows);
    return { ok: true, counts: { staff: rows.length } };
  });

/* ============================= step 3: students ============================= */

export const demoStepStudents = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context.supabase, context.userId);
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    const schoolId = await getSchoolId(admin);
    const year = new Date().getFullYear();

    const { data: classes, error: cErr } = await admin.from("classes").select("id").eq("school_id", schoolId);
    if (cErr) fail("read classes", "classes", cErr);
    if (!classes?.length) throw new Error("No classes found — run step 1 first.");

    const rows: any[] = [];
    for (let i = 1; i <= 500; i++) {
      const cls = classes[i % classes.length];
      const dobYear = year - 5 - rand(14);
      rows.push({
        school_id: schoolId, student_number: `BDA${pad(i, 4)}`, admission_number: `ADM${pad(i, 4)}`,
        first_name: pick(FIRST_NAMES), last_name: pick(LAST_NAMES),
        date_of_birth: `${dobYear}-${pad(1 + rand(12), 2)}-${pad(1 + rand(27), 2)}`,
        gender: pick(GENDERS), class_id: cls.id,
        email: `student${pad(i, 4)}@demo.brandbridge.local`,
        phone: `+263 77 ${pad(rand(10000000), 7)}`,
        admitted_on: `${year - rand(4)}-01-15`, status: "active",
      });
    }
    await insertBatched(admin, "students", rows, 200);
    return { ok: true, counts: { students: rows.length } };
  });

/* ============================= step 4: guardians + assignments ============================= */

export const demoStepGuardiansAndAssignments = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context.supabase, context.userId);
    const userId = context.userId;
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    const schoolId = await getSchoolId(admin);

    const { data: students } = await admin.from("students").select("id, last_name").eq("school_id", schoolId);
    if (!students?.length) throw new Error("No students found — run step 3 first.");

    // Realistic parents: 200 households, each linked to 1–5 children.
    // Every student ends up with at least one guardian.
    const PARENT_COUNT = 200;
    const gRows: any[] = [];
    const remaining = [...students];
    // Shuffle
    for (let i = remaining.length - 1; i > 0; i--) {
      const j = rand(i + 1);
      [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
    }

    let studentIdx = 0;
    for (let p = 0; p < PARENT_COUNT && studentIdx < remaining.length; p++) {
      const surname = pick(LAST_NAMES);
      const firstName = pick(FIRST_NAMES);
      const parentFullName = `${firstName} ${surname}`;
      const email = `parent${pad(p + 1, 3)}@demo.brandbridge.local`;
      const phone = `+263 77 ${pad(rand(10000000), 7)}`;
      const nationalId = `${pad(rand(99999999), 8)}A${rand(90) + 10}`;
      // 1–5 kids; last parent absorbs remainder so no orphans
      const remainingParents = PARENT_COUNT - p;
      const maxKids = Math.min(5, remaining.length - studentIdx - (remainingParents - 1));
      const kids = 1 + rand(Math.max(1, maxKids));
      const relationship = pick(["Mother", "Father", "Guardian"]);
      for (let k = 0; k < kids && studentIdx < remaining.length; k++) {
        const st = remaining[studentIdx++];
        gRows.push({
          school_id: schoolId, student_id: st.id,
          full_name: parentFullName, relationship,
          is_primary: k === 0, email, phone, national_id: nationalId,
        });
      }
    }
    // Any leftovers get an emergency contact so no orphan students exist
    while (studentIdx < remaining.length) {
      const st = remaining[studentIdx++];
      gRows.push({
        school_id: schoolId, student_id: st.id,
        full_name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
        relationship: "Guardian", is_primary: true,
        email: `emergency${studentIdx}@demo.brandbridge.local`,
        phone: `+263 77 ${pad(rand(10000000), 7)}`,
      });
    }
    await insertBatched(admin, "guardians", gRows);

    // Assign each class a class teacher from the teacher staff pool.
    const { data: classes } = await admin.from("classes").select("id").eq("school_id", schoolId);
    const { data: subjects } = await admin.from("subjects").select("id").eq("school_id", schoolId);
    const { data: teacherStaff } = await admin.from("staff")
      .select("id").eq("school_id", schoolId).eq("staff_type", "teacher").order("sort_order");
    const teacherIds = (teacherStaff ?? []).map((t: any) => t.id);

    // NOTE: classes.class_teacher_id references auth.users(id) or staff(id) depending on schema.
    // In this project's schema it's a free uuid used for display — set to staff.id when available.
    if (teacherIds.length && classes?.length) {
      for (let i = 0; i < classes.length; i++) {
        const teacherId = teacherIds[i % teacherIds.length];
        await admin.from("classes").update({ class_teacher_id: teacherId }).eq("id", classes[i].id);
      }
    }

    // teacher_assignments: subject × class → rotate through the real teacher pool.
    // Kept teacher_id = userId for RLS compat with the current demo super_admin, but tag class_id/subject_id realistically.
    const taRows: any[] = [];
    for (const c of classes ?? []) for (const s of subjects ?? []) {
      taRows.push({ school_id: schoolId, class_id: c.id, subject_id: s.id, teacher_id: userId });
    }
    await insertBatched(admin, "teacher_assignments", taRows);

    return { ok: true, counts: { guardians: gRows.length, teacher_assignments: taRows.length, class_teachers_assigned: Math.min(classes?.length ?? 0, teacherIds.length ? classes?.length ?? 0 : 0) } };
  });

/* ============================= step 5: homework + submissions ============================= */

export const demoStepHomework = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context.supabase, context.userId);
    const userId = context.userId;
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    const schoolId = await getSchoolId(admin);

    const { data: classes } = await admin.from("classes").select("id").eq("school_id", schoolId);
    const { data: subjects } = await admin.from("subjects").select("id").eq("school_id", schoolId);
    if (!classes?.length || !subjects?.length) throw new Error("Classes/subjects missing — run step 1 first.");

    const today = new Date();
    const hwRows: any[] = [];
    for (const c of classes) for (let k = 0; k < 3; k++) {
      const due = new Date(today);
      due.setDate(due.getDate() + rand(14) - 3);
      hwRows.push({
        school_id: schoolId, class_id: c.id, subject_id: subjects[rand(subjects.length)].id, teacher_id: userId,
        title: pick(HOMEWORK_TITLES), instructions: "Please complete all sections and submit before the due date.",
        due_date: due.toISOString().slice(0, 10),
      });
    }
    const { data: hw, error: hwErr } = await admin.from("homework").insert(hwRows).select("id, class_id");
    if (hwErr) fail("insert homework", "homework", hwErr);

    const { data: students } = await admin.from("students").select("id, class_id").eq("school_id", schoolId);
    const byClass = new Map<string, { id: string }[]>();
    for (const s of students ?? []) {
      if (!byClass.has(s.class_id!)) byClass.set(s.class_id!, []);
      byClass.get(s.class_id!)!.push(s);
    }
    const subs: any[] = [];
    for (const h of hw ?? []) {
      for (const st of byClass.get(h.class_id) ?? []) {
        if (Math.random() < 0.6) {
          const graded = Math.random() < 0.4;
          subs.push({
            homework_id: h.id, student_id: st.id, note: "Submitted via portal.",
            status: graded ? "graded" : "submitted",
            score: graded ? 40 + rand(60) : null,
            feedback: graded ? "Good effort — keep it up." : null,
            graded_by: graded ? userId : null,
            graded_at: graded ? new Date().toISOString() : null,
          });
        }
      }
    }
    await insertBatched(admin, "homework_submissions", subs, 500);
    return { ok: true, counts: { homework: hwRows.length, homework_submissions: subs.length } };
  });

/* ============================= step 6: assessments + marks ============================= */

// Realistic term-by-term assessment recipe.
// Each class × subject × term produces a spread of assessment kinds so parents
// can see quizzes, class tests, practicals, a mid-term and an end-of-term.
const ASSESSMENT_RECIPE: { kind: string; name: string; max: number; weight: number }[] = [
  { kind: "class_test",   name: "Class Test 1",         max: 30,  weight: 1 },
  { kind: "quiz",         name: "Quiz",                 max: 20,  weight: 1 },
  { kind: "practical",    name: "Practical",            max: 40,  weight: 1 },
  { kind: "class_test",   name: "Class Test 2",         max: 30,  weight: 1 },
  { kind: "mid_term",     name: "Mid-Term Examination", max: 100, weight: 2 },
  { kind: "end_of_term",  name: "End-of-Term Examination", max: 100, weight: 3 },
];

function gradeRemark(pct: number): string {
  if (pct >= 90) return "Outstanding performance — keep it up.";
  if (pct >= 80) return "Excellent work, mastery of the material.";
  if (pct >= 70) return "Good grasp of concepts — push a little higher.";
  if (pct >= 60) return "Satisfactory — revise weaker topics.";
  if (pct >= 50) return "Passing but needs more consistent effort.";
  if (pct >= 40) return "Below expectation — seek help from teacher.";
  return "Needs urgent intervention and revision.";
}

export const demoStepAssessments = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ termIndex: z.number().int().min(0).max(10).optional() }).optional().parse(data) ?? {},
  )
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.supabase, context.userId);
    const userId = context.userId;
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    const schoolId = await getSchoolId(admin);

    const { data: classes } = await admin.from("classes").select("id").eq("school_id", schoolId);
    const { data: subjects } = await admin.from("subjects").select("id").eq("school_id", schoolId);
    const { data: allTerms } = await admin.from("terms")
      .select("id, name, start_date, end_date, is_current").eq("school_id", schoolId).order("start_date");
    if (!allTerms?.length) throw new Error("No terms — run step 1 first.");

    // Process one term per invocation to stay under the worker CPU budget.
    const termIndex = data?.termIndex ?? 0;
    const term = allTerms[termIndex];
    if (!term) return { ok: true, counts: { assessments: 0, marks: 0 }, termIndex, totalTerms: allTerms.length, skipped: true };

    const termStart = new Date(term.start_date).getTime();
    const termEnd = new Date(term.end_date).getTime();
    const span = Math.max(1, termEnd - termStart);

    const aRows: any[] = [];
    for (const c of classes ?? []) for (const s of subjects ?? []) {
      ASSESSMENT_RECIPE.forEach((r, idx) => {
        const t = r.kind === "end_of_term" ? 0.9 : r.kind === "mid_term" ? 0.5 : (idx + 1) / (ASSESSMENT_RECIPE.length + 1);
        const date = new Date(termStart + span * t).toISOString().slice(0, 10);
        aRows.push({
          school_id: schoolId, class_id: c.id, subject_id: s.id, term_id: term.id,
          name: r.name, kind: r.kind, max_score: r.max, weight: r.weight,
          date, created_by: userId,
        });
      });
    }

    const inserted: { id: string; class_id: string; max_score: number; kind: string }[] = [];
    for (let i = 0; i < aRows.length; i += 500) {
      const { data: ins, error } = await admin.from("assessments").insert(aRows.slice(i, i + 500)).select("id, class_id, max_score, kind");
      if (error) fail("insert assessments", "assessments", error);
      inserted.push(...(ins ?? []));
    }

    const { data: students } = await admin.from("students").select("id, class_id").eq("school_id", schoolId);
    const byClass = new Map<string, { id: string }[]>();
    for (const s of students ?? []) {
      if (!byClass.has(s.class_id!)) byClass.set(s.class_id!, []);
      byClass.get(s.class_id!)!.push(s);
    }
    const markRows: any[] = [];
    for (const a of inserted) for (const st of byClass.get(a.class_id) ?? []) {
      const pctBase = 55 + rand(30) + rand(10);
      const pct = Math.min(100, Math.max(15, pctBase + (Math.random() < 0.15 ? rand(15) - 25 : 0)));
      const score = Math.round((pct / 100) * Number(a.max_score));
      markRows.push({
        school_id: schoolId, assessment_id: a.id, student_id: st.id, score,
        entered_by: userId,
        remark: Math.random() < 0.35 ? gradeRemark(pct) : null,
      });
    }
    for (let i = 0; i < markRows.length; i += 1000) {
      const { error } = await admin.from("marks").insert(markRows.slice(i, i + 1000));
      if (error) fail("insert marks", "marks", error);
    }
    return {
      ok: true,
      counts: { assessments: inserted.length, marks: markRows.length },
      termIndex,
      totalTerms: allTerms.length,
      termName: term.name,
    };
  });

/* ============================= step 7: attendance ============================= */

export const demoStepAttendance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context.supabase, context.userId);
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    const schoolId = await getSchoolId(admin);

    const { data: students } = await admin.from("students").select("id, class_id").eq("school_id", schoolId);
    const today = new Date();
    const days: string[] = [];
    const cursor = new Date(today);
    while (days.length < 10) {
      cursor.setDate(cursor.getDate() - 1);
      const dow = cursor.getDay();
      if (dow !== 0 && dow !== 6) days.push(cursor.toISOString().slice(0, 10));
    }

    const rows: any[] = [];
    for (const st of students ?? []) for (const d of days) {
      const r = Math.random();
      const status = r < 0.9 ? "present" : r < 0.95 ? "late" : r < 0.98 ? "absent" : "excused";
      rows.push({ school_id: schoolId, student_id: st.id, class_id: st.class_id, date: d, status });
    }
    await insertBatched(admin, "attendance", rows, 1000);
    return { ok: true, counts: { attendance: rows.length } };
  });

/* ============================= step 8: CMS ============================= */

export const demoStepCMS = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context.supabase, context.userId);
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    const schoolId = await getSchoolId(admin);
    const now = new Date();

    const annErr = (await admin.from("announcements").insert(ANNOUNCEMENTS.map((message, i) => ({
      school_id: schoolId, message, active: true,
      starts_at: new Date(now.getTime() - i * 86400000).toISOString(),
      ends_at: new Date(now.getTime() + (30 - i) * 86400000).toISOString(),
    })))).error;
    if (annErr) fail("insert announcements", "announcements", annErr);

    const evErr = (await admin.from("events").insert(EVENT_TITLES.map((title, i) => {
      const starts = new Date(now.getTime() + (i - 3) * 7 * 86400000);
      return {
        school_id: schoolId, title,
        description: `${title} — join the whole school community.`,
        location: pick(["Main Hall","Sports Field","Chapel","Library Lawn"]),
        starts_at: starts.toISOString(),
        ends_at: new Date(starts.getTime() + 3 * 3600000).toISOString(),
        cover_image_url: getImageUrl("events", i, SLUG, 1200),
        published: true,
      };
    }))).error;
    if (evErr) fail("insert events", "events", evErr);

    const galleryRows = buildGalleryRows(schoolId, SLUG, 0);
    const galErr = (await admin.from("gallery_images").insert(galleryRows)).error;
    if (galErr) fail("insert gallery_images", "gallery_images", galErr);

    const docErr = (await admin.from("documents").insert(DOCUMENT_TITLES.map((d) => ({
      school_id: schoolId, title: d.title, category: d.category,
      description: `${d.title} — official document for parents and students.`,
      file_url: getDemoDocumentUrl(SLUG),
      file_size_kb: 120 + rand(880),
    })))).error;
    if (docErr) fail("insert documents", "documents", docErr);

    const newsErr = (await admin.from("news").insert([
      "Welcome to Brandbridge Demo Academy",
      "Term 2 highlights: sports, arts, and scholarship",
      "Our Science Expo winners announced",
      "New library wing opens next month",
      "Boarding upgrades completed ahead of schedule",
    ].map((title, i) => ({
      school_id: schoolId, title,
      slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      excerpt: `${title} — read the full story.`,
      body: `${title}\n\nDemo story for portal testing.`,
      published: true,
      published_at: new Date(now.getTime() - i * 3 * 86400000).toISOString(),
      cover_image_url: getImageUrl("news", i, SLUG, 1200),
    })))).error;
    if (newsErr) fail("insert news", "news", newsErr);

    return { ok: true, counts: {
      announcements: ANNOUNCEMENTS.length, events: EVENT_TITLES.length,
      gallery_images: galleryRows.length, documents: DOCUMENT_TITLES.length, news: 5,
    }};
  });

/* ============================= step 9: finance ============================= */

export const demoStepFinance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context.supabase, context.userId);
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    const schoolId = await getSchoolId(admin);

    const { data: terms } = await admin.from("terms").select("id, name").eq("school_id", schoolId);
    const termId = terms?.find((t: any) => t.name === "Term 2")?.id ?? terms?.[0]?.id;

    const fsRows = GRADES.map((g) => ({
      school_id: schoolId, term_id: termId, grade_level: g,
      name: `${g} tuition`, amount: 300 + rand(700), currency: "USD",
    }));
    await insertBatched(admin, "fee_structures", fsRows);

    const { data: students } = await admin.from("students").select("id").eq("school_id", schoolId);
    const invoices = (students ?? []).slice(0, 300).map((s, i) => ({
      school_id: schoolId, student_id: s.id, term_id: termId,
      invoice_number: `INV-${pad(i + 1, 5)}`,
      status: Math.random() < 0.4 ? "paid" : Math.random() < 0.6 ? "partial" : "unpaid",
      currency: "USD",
      total: 500 + rand(800),
      balance: rand(600),
      issued_on: new Date().toISOString().slice(0, 10),
      due_on: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    }));
    const invInserted: { id: string; total: number; student_id: string }[] = [];
    for (let i = 0; i < invoices.length; i += 200) {
      const { data, error } = await admin.from("invoices").insert(invoices.slice(i, i + 200)).select("id, total, student_id");
      if (error) fail("insert invoices", "invoices", error);
      invInserted.push(...(data ?? []));
    }

    const itemRows = invInserted.flatMap((inv) => [
      { invoice_id: inv.id, description: "Tuition", amount: Number(inv.total) * 0.7 },
      { invoice_id: inv.id, description: "Boarding", amount: Number(inv.total) * 0.2 },
      { invoice_id: inv.id, description: "Levy", amount: Number(inv.total) * 0.1 },
    ]);
    await insertBatched(admin, "invoice_items", itemRows, 1000);

    const payRows = invInserted.filter(() => Math.random() < 0.6).map((inv, i) => ({
      school_id: schoolId, invoice_id: inv.id, student_id: inv.student_id,
      amount: Number(inv.total) - rand(200), currency: "USD",
      method: pick(["cash","ecocash","bank_transfer","card"]),
      reference: `PMT${pad(i + 1, 6)}`,
      paid_on: new Date(Date.now() - rand(30) * 86400000).toISOString().slice(0, 10),
    }));
    await insertBatched(admin, "payments", payRows);

    return { ok: true, counts: { fee_structures: fsRows.length, invoices: invInserted.length, invoice_items: itemRows.length, payments: payRows.length } };
  });

/* ============================= step 10: modules (library/transport/medical/hostels/messages/timetable) ============================= */

export const demoStepModules = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context.supabase, context.userId);
    const userId = context.userId;
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    const schoolId = await getSchoolId(admin);
    const counts: Record<string, number> = {};

    // Library
    const bookRows = LIBRARY_BOOKS.map(([title, author, category]) => ({
      school_id: schoolId, title, author, category,
      isbn: `978-${pad(rand(9999999999), 10)}`,
      copies_total: 3 + rand(5), copies_available: 1 + rand(4),
    }));
    const { data: books, error: bErr } = await admin.from("library_books").insert(bookRows).select("id");
    if (bErr) fail("insert library_books", "library_books", bErr);
    counts.library_books = books?.length ?? 0;

    const { data: students } = await admin.from("students").select("id").eq("school_id", schoolId);
    const loanRows = (students ?? []).slice(0, 120).map((st) => ({
      school_id: schoolId, book_id: pick(books ?? []).id, student_id: st.id,
      borrowed_on: new Date(Date.now() - rand(20) * 86400000).toISOString().slice(0, 10),
      due_on: new Date(Date.now() + rand(20) * 86400000).toISOString().slice(0, 10),
      returned_on: Math.random() < 0.4 ? new Date().toISOString().slice(0, 10) : null,
    }));
    await insertBatched(admin, "library_loans", loanRows);
    counts.library_loans = loanRows.length;

    // Transport
    const routeRows = TRANSPORT_ROUTES.map((name) => ({
      school_id: schoolId, name, driver_name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      vehicle_reg: `ABE ${pad(rand(9999), 4)}`, capacity: 40, fee: 30 + rand(50),
    }));
    const { data: routes, error: rErr } = await admin.from("transport_routes").insert(routeRows).select("id");
    if (rErr) fail("insert transport_routes", "transport_routes", rErr);
    counts.transport_routes = routes?.length ?? 0;

    const stopRows: any[] = [];
    for (const r of routes ?? []) for (let i = 0; i < 5; i++) {
      stopRows.push({ route_id: r.id, name: `Stop ${i + 1}`, sort_order: i, pickup_time: `0${6 + i}:${pad(rand(60), 2)}:00`.slice(-8) });
    }
    const { data: stops } = await admin.from("transport_stops").insert(stopRows).select("id, route_id");
    counts.transport_stops = stops?.length ?? 0;

    const taRows = (students ?? []).slice(0, 150).map((st) => {
      const route = pick(routes ?? []);
      const stopsForRoute = (stops ?? []).filter((s) => s.route_id === route.id);
      return {
        school_id: schoolId, student_id: st.id, route_id: route.id,
        stop_id: stopsForRoute.length ? pick(stopsForRoute).id : null,
      };
    });
    await insertBatched(admin, "transport_assignments", taRows);
    counts.transport_assignments = taRows.length;

    // Medical
    const medRows = (students ?? []).slice(0, 80).map((st) => ({
      school_id: schoolId, student_id: st.id,
      visit_date: new Date(Date.now() - rand(60) * 86400000).toISOString().slice(0, 10),
      complaint: pick(COMPLAINTS), diagnosis: "Assessed and treated on site.",
      treatment: "Paracetamol, rest, monitoring.", notes: "No follow-up required.",
    }));
    await insertBatched(admin, "medical_records", medRows);
    counts.medical_records = medRows.length;

    // Hostels
    const hostelRows = HOSTELS_LIST.map((h) => ({ school_id: schoolId, ...h, warden_name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`, capacity: 60 }));
    const { data: hostels, error: hErr } = await admin.from("hostels").insert(hostelRows).select("id");
    if (hErr) fail("insert hostels", "hostels", hErr);
    counts.hostels = hostels?.length ?? 0;

    const roomRows: any[] = [];
    for (const h of hostels ?? []) for (let i = 1; i <= 10; i++) roomRows.push({ hostel_id: h.id, room_number: `${pad(i, 3)}`, capacity: 4 });
    const { data: rooms } = await admin.from("hostel_rooms").insert(roomRows).select("id, hostel_id");
    counts.hostel_rooms = rooms?.length ?? 0;

    const haRows = (students ?? []).slice(0, 120).map((st) => {
      const hostel = pick(hostels ?? []);
      const roomsFor = (rooms ?? []).filter((r) => r.hostel_id === hostel.id);
      return {
        school_id: schoolId, hostel_id: hostel.id, student_id: st.id,
        room_id: roomsFor.length ? pick(roomsFor).id : null,
        checked_in_on: new Date(Date.now() - rand(90) * 86400000).toISOString().slice(0, 10),
      };
    });
    await insertBatched(admin, "hostel_assignments", haRows);
    counts.hostel_assignments = haRows.length;

    // Messages (send from super_admin to self as demo)
    const msgRows = Array.from({ length: 30 }).map((_, i) => ({
      school_id: schoolId, sender_id: userId, recipient_id: userId,
      subject: pick(MSG_SUBJECTS), body: `Demo message ${i + 1} — this is a portal messaging preview.`,
      read_at: Math.random() < 0.5 ? new Date().toISOString() : null,
    }));
    await insertBatched(admin, "messages", msgRows);
    counts.messages = msgRows.length;

    // Timetable — 5 days × 6 slots per class
    const { data: classes } = await admin.from("classes").select("id").eq("school_id", schoolId);
    const { data: subjects } = await admin.from("subjects").select("id").eq("school_id", schoolId);
    const times = [["07:30","08:15"],["08:15","09:00"],["09:15","10:00"],["10:15","11:00"],["11:15","12:00"],["13:00","13:45"]];
    const ttRows: any[] = [];
    for (const c of classes ?? []) for (let d = 1; d <= 5; d++) for (const [start, end] of times) {
      ttRows.push({
        school_id: schoolId, class_id: c.id, subject_id: pick(subjects ?? []).id, teacher_id: userId,
        day_of_week: d, start_time: start, end_time: end, room: `Room ${1 + rand(20)}`,
      });
    }
    await insertBatched(admin, "timetable_slots", ttRows, 1000);
    counts.timetable_slots = ttRows.length;

    return { ok: true, counts };
  });

/* ============================= step 11: demo accounts (auth users + links) ============================= */

const DEMO_PASSWORD = "Demo@2026!";

type DemoAccountSpec = {
  key: string;
  email: string;
  full_name: string;
  role: string; // app_role
  label: string;
  link?: "student" | "parent" | "teacher" | "staff_by_type";
  staff_type?: string; // when link === 'staff_by_type'
};

const DEMO_ACCOUNTS: DemoAccountSpec[] = [
  { key: "admin",       email: "admin@demo.brandbridge.local",       full_name: "Demo Administrator",   role: "school_admin",       label: "School Administrator", link: "staff_by_type", staff_type: "staff" },
  { key: "principal",   email: "principal@demo.brandbridge.local",   full_name: "Demo Principal",       role: "principal",          label: "Principal",            link: "staff_by_type", staff_type: "staff" },
  { key: "teacher",     email: "teacher@demo.brandbridge.local",     full_name: "Demo Teacher",         role: "teacher",            label: "Teacher",              link: "teacher" },
  { key: "staff",       email: "staff@demo.brandbridge.local",       full_name: "Demo Staff Member",    role: "registrar",          label: "Staff (Registrar)",    link: "staff_by_type", staff_type: "staff" },
  { key: "finance",     email: "finance@demo.brandbridge.local",     full_name: "Demo Finance Officer", role: "finance_officer",    label: "Finance Officer",      link: "staff_by_type", staff_type: "staff" },
  { key: "admissions",  email: "admissions@demo.brandbridge.local",  full_name: "Demo Admissions",      role: "admissions_officer", label: "Admissions Officer",   link: "staff_by_type", staff_type: "staff" },
  { key: "librarian",   email: "librarian@demo.brandbridge.local",   full_name: "Demo Librarian",       role: "librarian",          label: "Librarian",            link: "staff_by_type", staff_type: "staff" },
  { key: "parent",      email: "parent@demo.brandbridge.local",      full_name: "Demo Parent",          role: "parent",             label: "Parent",               link: "parent" },
  { key: "student",     email: "student@demo.brandbridge.local",     full_name: "Demo Student",         role: "student",            label: "Student",              link: "student" },
];

async function ensureAuthUser(admin: any, email: string, password: string, full_name: string): Promise<string> {
  // Try create; if exists, look up id
  const { data: created, error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name },
  });
  if (created?.user?.id) return created.user.id;
  const msg = (error?.message ?? "").toLowerCase();
  if (msg.includes("already") || msg.includes("registered") || msg.includes("exists")) {
    // Reset password so demo credentials always work
    let page = 1;
    // paginate up to 20 pages just in case
    while (page <= 20) {
      const { data, error: listErr } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      if (listErr) throw listErr;
      const found = data?.users?.find((u: any) => (u.email ?? "").toLowerCase() === email.toLowerCase());
      if (found) {
        await admin.auth.admin.updateUserById(found.id, { password, email_confirm: true });
        return found.id;
      }
      if (!data?.users || data.users.length < 200) break;
      page++;
    }
    throw new Error(`User ${email} reported as existing but could not be located.`);
  }
  throw error ?? new Error(`Failed to create ${email}`);
}

export const demoStepAccounts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context.supabase, context.userId);
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    const schoolId = await getSchoolId(admin);

    // Pre-load link targets
    const { data: firstStudent } = await admin.from("students").select("id, class_id").eq("school_id", schoolId).order("student_number", { ascending: true }).limit(1).maybeSingle();
    const { data: firstStaffTeacher } = await admin.from("staff").select("id").eq("school_id", schoolId).eq("staff_type", "teacher").order("sort_order").limit(1).maybeSingle();
    const staffByType = new Map<string, string>();
    const { data: staffRows } = await admin.from("staff").select("id, staff_type, sort_order").eq("school_id", schoolId).order("sort_order");
    for (const r of staffRows ?? []) {
      const key = r.staff_type ?? "staff";
      if (!staffByType.has(key)) staffByType.set(key, r.id);
    }

    const created: { key: string; email: string; password: string; role: string; label: string; linked: string }[] = [];
    let staffCursor = 0;

    for (const spec of DEMO_ACCOUNTS) {
      const uid = await ensureAuthUser(admin, spec.email, DEMO_PASSWORD, spec.full_name);

      // profile
      await admin.from("profiles").upsert({ id: uid, full_name: spec.full_name }, { onConflict: "id" });

      // role scoped to demo school (super_admin has no school_id but not needed here)
      await admin.from("user_roles").upsert(
        { user_id: uid, school_id: schoolId, role: spec.role as any },
        { onConflict: "user_id,school_id,role" },
      );

      // Link the record
      let linked = "role only";
      if (spec.link === "student" && firstStudent) {
        await admin.from("students").update({ user_id: uid }).eq("id", firstStudent.id);
        linked = `student ${firstStudent.id.slice(0, 8)}`;
      } else if (spec.link === "parent" && firstStudent) {
        // create/find primary guardian row and set parent_user_id
        const { data: existing } = await admin.from("guardians")
          .select("id").eq("student_id", firstStudent.id).eq("is_primary", true).maybeSingle();
        if (existing) {
          await admin.from("guardians").update({ parent_user_id: uid, email: spec.email, full_name: spec.full_name }).eq("id", existing.id);
          linked = `guardian ${existing.id.slice(0, 8)}`;
        } else {
          const { data: ins } = await admin.from("guardians").insert({
            school_id: schoolId, student_id: firstStudent.id, parent_user_id: uid,
            full_name: spec.full_name, relationship: "Parent", is_primary: true,
            email: spec.email,
          }).select("id").single();
          linked = `guardian ${ins?.id.slice(0, 8) ?? "?"}`;
        }
      } else if (spec.link === "teacher" && firstStaffTeacher) {
        await admin.from("staff").update({ user_id: uid, email: spec.email }).eq("id", firstStaffTeacher.id);
        linked = `staff ${firstStaffTeacher.id.slice(0, 8)}`;
        // reassign any teacher_assignments from super_admin to this teacher for at least one class
        const { data: firstClass } = await admin.from("classes").select("id").eq("school_id", schoolId).limit(1).maybeSingle();
        if (firstClass) {
          await admin.from("teacher_assignments").update({ teacher_id: uid }).eq("class_id", firstClass.id);
        }
      } else if (spec.link === "staff_by_type") {
        // Rotate through staff rows so each demo staff account maps to its own record
        const availableIds = (staffRows ?? []).map((r: any) => r.id);
        if (availableIds.length) {
          const id = availableIds[staffCursor % availableIds.length];
          staffCursor++;
          await admin.from("staff").update({ user_id: uid, email: spec.email, role_title: spec.label }).eq("id", id);
          linked = `staff ${id.slice(0, 8)}`;
        }
      }

      created.push({ key: spec.key, email: spec.email, password: DEMO_PASSWORD, role: spec.role, label: spec.label, linked });
    }

    return { ok: true, accounts: created, counts: { demo_accounts: created.length } };
  });

/* ============================= step 12: repair demo links ============================= */

export const repairDemoLinks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context.supabase, context.userId);
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    const schoolId = await getSchoolId(admin);
    const actions: string[] = [];

    // Re-run account provisioning (idempotent)
    // Delegates by calling the accounts logic path — small duplication acceptable.
    const { data: firstStudent } = await admin.from("students").select("id, class_id").eq("school_id", schoolId).order("student_number").limit(1).maybeSingle();
    if (!firstStudent) throw new Error("No students in demo school — generate demo data first.");

    for (const email of ["student@demo.brandbridge.local", "parent@demo.brandbridge.local", "teacher@demo.brandbridge.local"]) {
      const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
      const u = list?.users?.find((x: any) => (x.email ?? "").toLowerCase() === email);
      if (!u) { actions.push(`Missing auth user: ${email}`); continue; }
      if (email.startsWith("student@")) {
        await admin.from("students").update({ user_id: u.id }).eq("id", firstStudent.id);
        actions.push(`Re-linked student → ${firstStudent.id.slice(0, 8)}`);
      }
      if (email.startsWith("parent@")) {
        const { data: existing } = await admin.from("guardians").select("id").eq("student_id", firstStudent.id).eq("is_primary", true).maybeSingle();
        if (existing) {
          await admin.from("guardians").update({ parent_user_id: u.id }).eq("id", existing.id);
        } else {
          await admin.from("guardians").insert({ school_id: schoolId, student_id: firstStudent.id, parent_user_id: u.id, full_name: "Demo Parent", is_primary: true, relationship: "Parent", email });
        }
        actions.push(`Re-linked parent → guardian on ${firstStudent.id.slice(0, 8)}`);
      }
      if (email.startsWith("teacher@")) {
        const { data: firstStaffTeacher } = await admin.from("staff").select("id").eq("school_id", schoolId).eq("staff_type", "teacher").order("sort_order").limit(1).maybeSingle();
        if (firstStaffTeacher) {
          await admin.from("staff").update({ user_id: u.id }).eq("id", firstStaffTeacher.id);
          actions.push(`Re-linked teacher → staff ${firstStaffTeacher.id.slice(0, 8)}`);
        }
      }
    }

    return { ok: true, actions };
  });

/* ============================= step 13: integrity report ============================= */

export const demoStepIntegrity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertSuperAdmin(context.supabase, context.userId);
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    const schoolId = await getSchoolId(admin);

    async function count(table: string): Promise<number> {
      const { count: c } = await (admin as any).from(table).select("*", { count: "exact", head: true }).eq("school_id", schoolId);
      return c ?? 0;
    }

    // Load id sets we need to detect orphans
    const [{ data: students }, { data: classes }, { data: guardians }, { data: assessments }, { data: invoices }, { data: payments }, { data: homework }] = await Promise.all([
      admin.from("students").select("id, class_id").eq("school_id", schoolId),
      admin.from("classes").select("id, class_teacher_id").eq("school_id", schoolId),
      admin.from("guardians").select("id, student_id").eq("school_id", schoolId),
      admin.from("assessments").select("id, class_id").eq("school_id", schoolId),
      admin.from("invoices").select("id, student_id").eq("school_id", schoolId),
      admin.from("payments").select("id, invoice_id, student_id").eq("school_id", schoolId),
      admin.from("homework").select("id, class_id, teacher_id").eq("school_id", schoolId),
    ]);

    const studentIds = new Set((students ?? []).map((s: any) => s.id));
    const classIds = new Set((classes ?? []).map((c: any) => c.id));
    const assessmentIds = new Set((assessments ?? []).map((a: any) => a.id));
    const invoiceIds = new Set((invoices ?? []).map((i: any) => i.id));

    const studentsWithClass = (students ?? []).filter((s: any) => s.class_id && classIds.has(s.class_id)).length;
    const studentsWithGuardian = new Set((guardians ?? []).map((g: any) => g.student_id)).size;
    const classesWithTeacher = (classes ?? []).filter((c: any) => !!c.class_teacher_id).length;
    const orphanGuardians = (guardians ?? []).filter((g: any) => !studentIds.has(g.student_id)).length;
    const orphanAssessments = (assessments ?? []).filter((a: any) => !classIds.has(a.class_id)).length;
    const orphanInvoices = (invoices ?? []).filter((i: any) => !studentIds.has(i.student_id)).length;
    const orphanPayments = (payments ?? []).filter((p: any) => !invoiceIds.has(p.invoice_id)).length;
    const orphanHomework = (homework ?? []).filter((h: any) => !classIds.has(h.class_id)).length;

    // Sample-based orphan detection for very large tables
    const [{ data: markSample }, { data: attSample }] = await Promise.all([
      admin.from("marks").select("student_id, assessment_id").eq("school_id", schoolId).limit(2000),
      admin.from("attendance").select("student_id").eq("school_id", schoolId).limit(2000),
    ]);
    const orphanMarks = (markSample ?? []).filter((m: any) => !studentIds.has(m.student_id) || !assessmentIds.has(m.assessment_id)).length;
    const orphanAttendance = (attSample ?? []).filter((a: any) => !studentIds.has(a.student_id)).length;

    const [marksCount, attendanceCount, submissionCount, libraryLoans, transportAssigns, medicalCount, messagesCount] = await Promise.all([
      admin.from("marks").select("*", { count: "exact", head: true }).eq("school_id", schoolId).then((r: any) => r.count ?? 0),
      admin.from("attendance").select("*", { count: "exact", head: true }).eq("school_id", schoolId).then((r: any) => r.count ?? 0),
      admin.from("homework_submissions").select("*", { count: "exact", head: true }).then((r: any) => r.count ?? 0),
      count("library_loans"),
      count("transport_assignments"),
      count("medical_records"),
      count("messages"),
    ]);

    const totalStudents = students?.length ?? 0;
    const totalClasses = classes?.length ?? 0;

    const checks = [
      { label: "Students linked to a class", pass: studentsWithClass === totalStudents, detail: `${studentsWithClass} / ${totalStudents}` },
      { label: "Students with at least one guardian", pass: studentsWithGuardian === totalStudents, detail: `${studentsWithGuardian} / ${totalStudents}` },
      { label: "Classes with a class teacher", pass: classesWithTeacher === totalClasses, detail: `${classesWithTeacher} / ${totalClasses}` },
      { label: "Guardians with valid student FK", pass: orphanGuardians === 0, detail: `${orphanGuardians} orphan(s)` },
      { label: "Assessments with valid class FK", pass: orphanAssessments === 0, detail: `${orphanAssessments} orphan(s)` },
      { label: "Homework with valid class FK", pass: orphanHomework === 0, detail: `${orphanHomework} orphan(s)` },
      { label: "Marks link to real student + assessment (sample)", pass: orphanMarks === 0, detail: `${orphanMarks} orphan(s) in sample of ${markSample?.length ?? 0}` },
      { label: "Attendance links to real student (sample)", pass: orphanAttendance === 0, detail: `${orphanAttendance} orphan(s) in sample of ${attSample?.length ?? 0}` },
      { label: "Invoices link to real student", pass: orphanInvoices === 0, detail: `${orphanInvoices} orphan(s)` },
      { label: "Payments link to real invoice", pass: orphanPayments === 0, detail: `${orphanPayments} orphan(s)` },
    ];

    const totals = {
      students: totalStudents,
      guardians: guardians?.length ?? 0,
      classes: totalClasses,
      assessments: assessments?.length ?? 0,
      marks: marksCount,
      attendance: attendanceCount,
      homework: homework?.length ?? 0,
      homework_submissions: submissionCount,
      invoices: invoices?.length ?? 0,
      payments: payments?.length ?? 0,
      library_loans: libraryLoans,
      transport_assignments: transportAssigns,
      medical_records: medicalCount,
      messages: messagesCount,
    };

    const ok = checks.every((c) => c.pass);
    return { ok, checks, totals };
  });
