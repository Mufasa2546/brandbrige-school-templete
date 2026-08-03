import { createServerFn } from "@tanstack/react-start";
import { z, ZodError } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { buildGalleryRows, buildHeroImages, getDemoDocumentUrl, getImageUrl, getLogoUrl } from "@/lib/image-catalog";

const FIELD_LABELS: Record<string, string> = {
  name: "School name",
  slug: "URL slug",
  subdomain: "Subdomain",
  custom_domain: "Custom domain",
  admin_full_name: "Administrator full name",
  admin_email: "Administrator email",
  admin_password: "Administrator password",
  primary_color: "Primary color",
  secondary_color: "Secondary color",
  accent_color: "Accent color",
  school_type: "School type",
  ownership: "Ownership",
  curriculum: "Curriculum",
  subscription_tier: "Subscription tier",
  email: "School email",
  year_founded: "Year founded",
  terms_per_year: "Terms per year",
};

function friendlyZod(err: ZodError): string {
  const first = err.issues[0];
  const path = first.path.join(".");
  const label = FIELD_LABELS[path] ?? path ?? "Field";
  if (first.code === "invalid_type" && (first as any).received === "undefined") return `${label} is required.`;
  if (first.code === "too_small") return `${label} must be at least ${(first as any).minimum} characters.`;
  if (first.code === "invalid_string" && (first as any).validation === "email") return `${label} is not a valid email address.`;
  if (first.code === "invalid_string" && (first as any).validation === "regex") {
    if (path === "slug" || path === "subdomain") return `${label} may only contain lowercase letters, numbers and hyphens.`;
  }
  return `${label}: ${first.message}`;
}


const ModulesSchema = z.record(z.string(), z.boolean());

const ProvisionSchema = z.object({
  // General
  name: z.string().min(2),
  short_name: z.string().optional().nullable(),
  slug: z.string().regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers, hyphens only"),
  school_type: z.enum(["primary", "secondary", "combined", "college", "university", "training"]).default("secondary"),
  ownership: z.enum(["government", "private", "trust", "mission", "other"]).default("private"),
  motto: z.string().optional().nullable(),
  mission: z.string().optional().nullable(),
  vision: z.string().optional().nullable(),
  year_founded: z.number().int().min(1800).max(2100).optional().nullable(),
  registration_number: z.string().optional().nullable(),
  // Contact
  phone: z.string().optional().nullable(),
  whatsapp: z.string().optional().nullable(),
  email: z.string().email().optional().nullable(),
  website: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  province: z.string().optional().nullable(),
  country: z.string().default("Zimbabwe"),
  gps_lat: z.number().optional().nullable(),
  gps_lng: z.number().optional().nullable(),
  maps_url: z.string().optional().nullable(),
  // Branding
  logo_url: z.string().optional().nullable(),
  favicon_url: z.string().optional().nullable(),
  login_bg_url: z.string().optional().nullable(),
  hero_image_url: z.string().optional().nullable(),
  primary_color: z.string().default("#0b2340"),
  secondary_color: z.string().default("#8b0e2f"),
  accent_color: z.string().default("#c8a24b"),
  font_heading: z.string().default("Cormorant Garamond"),
  font_body: z.string().default("Inter"),
  dark_mode_enabled: z.boolean().default(false),
  // Domain
  subdomain: z.string().regex(/^[a-z0-9-]+$/),
  custom_domain: z.string().optional().nullable(),
  // Academic
  curriculum: z.enum(["zimsec", "cambridge", "ib", "other"]).default("zimsec"),
  terms_per_year: z.number().int().min(1).max(4).default(3),
  academic_year_name: z.string().default(String(new Date().getFullYear())),
  grades_offered: z.array(z.string()).default([]),
  streams: z.array(z.string()).default([]),
  subjects: z.array(z.string()).default([]),
  departments: z.array(z.string()).default([]),
  // Administrator
  admin_full_name: z.string().min(2),
  admin_email: z.string().email(),
  admin_phone: z.string().optional().nullable(),
  admin_password: z.string()
    .min(8, "Administrator password must be at least 8 characters.")
    .refine((v) => /[A-Z]/.test(v), "Administrator password must include an uppercase letter.")
    .refine((v) => /[a-z]/.test(v), "Administrator password must include a lowercase letter.")
    .refine((v) => /[0-9]/.test(v), "Administrator password must include a number.")
    .refine((v) => /[^A-Za-z0-9]/.test(v), "Administrator password must include a special character."),

  // Subscription / Modules
  subscription_tier: z.enum(["bronze", "silver", "gold", "enterprise"]).default("silver"),
  modules_enabled: ModulesSchema.default({}),
});

export type ProvisionInput = z.infer<typeof ProvisionSchema>;

export const checkSubdomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ subdomain: z.string(), slug: z.string().optional(), domain: z.string().optional() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [sub, slug, dom] = await Promise.all([
      supabaseAdmin.from("schools").select("id").eq("subdomain", data.subdomain).maybeSingle(),
      data.slug ? supabaseAdmin.from("schools").select("id").eq("slug", data.slug).maybeSingle() : Promise.resolve({ data: null } as any),
      data.domain ? supabaseAdmin.from("school_domains").select("id").eq("domain", data.domain).maybeSingle() : Promise.resolve({ data: null } as any),
    ]);
    return {
      subdomain_available: !sub.data,
      slug_available: !slug.data,
      domain_available: !dom.data,
    };
  });

async function assertSuperAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase.rpc("is_super_admin", { _user_id: userId });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: super admin required.");
}

// Curriculum-based default subject presets
const SUBJECT_PRESETS: Record<string, string[]> = {
  zimsec: ["English", "Mathematics", "Shona", "Ndebele", "Combined Science", "Physics", "Chemistry", "Biology", "History", "Geography", "Religious Studies", "Accounting", "Business Studies", "Economics", "Computer Science", "Physical Education"],
  cambridge: ["English Language", "English Literature", "Mathematics", "Additional Mathematics", "Biology", "Chemistry", "Physics", "Combined Science", "History", "Geography", "Business Studies", "Accounting", "Economics", "Computer Science", "Art & Design", "Physical Education"],
  ib: ["English A: Language & Literature", "Mathematics: Analysis", "Biology", "Chemistry", "Physics", "History", "Geography", "Economics", "Business Management", "Computer Science", "Visual Arts", "Theory of Knowledge"],
  other: ["English", "Mathematics", "Science", "Social Studies"],
};

const DEFAULT_DEPARTMENTS = ["Sciences", "Humanities", "Languages", "Commercials", "Arts", "Sports"];

const DEFAULT_PAGES = [
  { slug: "about", title: "About Us", body: "Welcome to our school. Edit this page from the admin dashboard." },
  { slug: "academics", title: "Academics", body: "Our academic programme prepares students for excellence." },
  { slug: "admissions", title: "Admissions", body: "We welcome applications year-round." },
  { slug: "student-life", title: "Student Life", body: "Life at our school is rich and rewarding." },
  { slug: "downloads", title: "Downloads", body: "Forms, prospectus, and useful documents." },
  { slug: "contact", title: "Contact Us", body: "Get in touch with our team." },
  { slug: "privacy", title: "Privacy Policy", body: "Placeholder privacy policy." },
  { slug: "terms", title: "Terms of Use", body: "Placeholder terms of use." },
  { slug: "careers", title: "Careers", body: "Join our team." },
  { slug: "faqs", title: "FAQs", body: "Frequently asked questions." },
];

export const provisionSchool = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => {
    try { return ProvisionSchema.parse(d); }
    catch (e) { if (e instanceof ZodError) throw new Error(friendlyZod(e)); throw e; }
  })
  .handler(async ({ data, context }) => {
    await assertSuperAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");


    // 0. Uniqueness pre-check
    const [{ data: dupSlug }, { data: dupSub }] = await Promise.all([
      supabaseAdmin.from("schools").select("id").eq("slug", data.slug).maybeSingle(),
      supabaseAdmin.from("schools").select("id").eq("subdomain", data.subdomain).maybeSingle(),
    ]);
    if (dupSlug) throw new Error(`Slug "${data.slug}" already in use.`);
    if (dupSub) throw new Error(`Subdomain "${data.subdomain}" already in use.`);

    // Normalize inputs: trim strings, collapse empty/short to null, and set sensible fallbacks
    // so newly provisioned schools never render with stray whitespace or blank sections.
    const clean = (v: string | null | undefined, min = 1): string | null => {
      if (!v) return null;
      const t = v.replace(/\s+/g, " ").trim();
      return t.length >= min ? t : null;
    };
    const properName = (clean(data.name) ?? "School").replace(/\b([a-z])/g, (m) => m.toUpperCase());
    const shortName = clean(data.short_name) ?? properName;
    const motto = clean(data.motto, 3) ?? "Learn. Lead. Serve.";
    const mission = clean(data.mission, 8) ?? `${properName} is committed to nurturing well-rounded learners through academic excellence, character development and service.`;
    const vision = clean(data.vision, 8) ?? `To be a leading centre of learning that empowers every learner to thrive in a changing world.`;
    const metaDescription = `${properName} — ${motto}`.slice(0, 155);

    // 1. Resolve subscription plan
    const { data: plan } = await supabaseAdmin.from("subscription_plans").select("id").eq("tier", data.subscription_tier).maybeSingle();
    const tenantHeroImages = data.hero_image_url ? [data.hero_image_url, ...buildHeroImages(data.slug, 49)] : buildHeroImages(data.slug, 50);
    const tenantLogo = data.logo_url || getLogoUrl(properName, data.primary_color, data.accent_color);
    const tenantFavicon = data.favicon_url || tenantLogo;

    // 2. Create school
    const { data: school, error: sErr } = await supabaseAdmin
      .from("schools")
      .insert({
        slug: data.slug,
        subdomain: data.subdomain,
        name: properName,
        short_name: shortName,
        school_type: data.school_type as any,
        ownership: data.ownership,
        motto,
        mission,
        vision,
        meta_description: metaDescription,
        year_founded: data.year_founded,
        established_year: data.year_founded,
        registration_number: data.registration_number,
        phone: clean(data.phone),
        whatsapp: clean(data.whatsapp),
        email: clean(data.email),
        website: clean(data.website),
        address: clean(data.address),
        city: clean(data.city),
        province: clean(data.province),
        country: data.country,
        gps_lat: data.gps_lat,
        gps_lng: data.gps_lng,
        maps_url: clean(data.maps_url),
        logo_url: tenantLogo,
        favicon_url: tenantFavicon,
        login_bg_url: data.login_bg_url || getImageUrl("background", 0, data.slug),
        hero_images: tenantHeroImages,
        gallery_preview: tenantHeroImages.slice(0, 6),
        principal_photo_url: getImageUrl("staff", 0, data.slug),
        primary_color: data.primary_color,
        secondary_color: data.secondary_color,
        accent_color: data.accent_color,
        font_heading: data.font_heading,
        font_body: data.font_body,
        dark_mode_enabled: data.dark_mode_enabled,
        curriculum: data.curriculum as any,
        terms_per_year: data.terms_per_year,
        grades_offered: data.grades_offered,
        streams: data.streams,
        modules_enabled: data.modules_enabled,
        subscription_plan_id: plan?.id ?? null,
        subscription_tier: data.subscription_tier as any,
        status: "active" as any,
      })
      .select()
      .single();
    if (sErr || !school) throw new Error(sErr?.message ?? "Failed to create school");
    const school_id = school.id;

    try {
      // 3. Domains — auto-provision the platform subdomain (verified, SSL-active
      //    at the wildcard cert level) plus any custom domain the user added.
      const rootDomain = "brandbridgeweb.site";
      const nowIso = new Date().toISOString();
      const subdomainRow = {
        school_id,
        domain: `${data.subdomain}.${rootDomain}`,
        kind: "subdomain",
        is_primary: !data.custom_domain,
        verified: true,
        verified_at: nowIso,
        ssl_status: "active",
        ssl_checked_at: nowIso,
        force_https: true,
        redirect_to_primary: false,
      };
      const rows: any[] = [subdomainRow];
      if (data.custom_domain) {
        rows.push({
          school_id,
          domain: data.custom_domain.toLowerCase(),
          kind: "primary",
          is_primary: true,
          verified: false,
          ssl_status: "pending",
        });
      }
      await supabaseAdmin.from("school_domains").insert(rows);

      // 4. Departments
      const depNames = data.departments.length ? data.departments : DEFAULT_DEPARTMENTS;
      const { data: deps } = await supabaseAdmin
        .from("departments")
        .insert(depNames.map((n, i) => ({ school_id, name: n, sort_order: i })))
        .select();

      // 5. Subjects
      const subjNames = data.subjects.length ? data.subjects : SUBJECT_PRESETS[data.curriculum] ?? SUBJECT_PRESETS.other;
      await supabaseAdmin
        .from("subjects")
        .insert(subjNames.map((n) => ({ school_id, name: n, department_id: deps?.[0]?.id ?? null })));

      // 6. Academic year + terms
      const year = new Date().getFullYear();
      const { data: ay } = await supabaseAdmin
        .from("academic_years")
        .insert({ school_id, name: data.academic_year_name, start_date: `${year}-01-01`, end_date: `${year}-12-31`, is_current: true })
        .select()
        .single();

      if (ay) {
        const termsRows = Array.from({ length: data.terms_per_year }, (_, i) => {
          const monthsPerTerm = Math.floor(12 / data.terms_per_year);
          const startMonth = i * monthsPerTerm + 1;
          const endMonth = Math.min(startMonth + monthsPerTerm - 1, 12);
          return {
            school_id,
            academic_year_id: ay.id,
            name: `Term ${i + 1}`,
            start_date: `${year}-${String(startMonth).padStart(2, "0")}-01`,
            end_date: `${year}-${String(endMonth).padStart(2, "0")}-28`,
            is_current: i === 0,
          };
        });
        await supabaseAdmin.from("terms").insert(termsRows);
      }

      // 7. Classes: grade x stream
      const grades = data.grades_offered.length ? data.grades_offered : ["Form 1", "Form 2", "Form 3", "Form 4"];
      const streams = data.streams.length ? data.streams : ["A"];
      const classes: any[] = [];
      for (const g of grades) for (const s of streams) classes.push({ school_id, academic_year_id: ay?.id, name: `${g}${s}`.trim(), grade_level: g });
      if (classes.length) await supabaseAdmin.from("classes").insert(classes);

      // 8. Pages
      await supabaseAdmin.from("pages").insert(DEFAULT_PAGES.map((p) => ({ ...p, school_id })));
      await supabaseAdmin.from("gallery_images").insert(buildGalleryRows(school_id, data.slug, 0).slice(0, 60));
      await supabaseAdmin.from("documents").insert([
        { school_id, title: "Prospectus", category: "Admissions", description: "School admissions prospectus.", file_url: getDemoDocumentUrl(data.slug), file_size_kb: 480 },
        { school_id, title: "Application Form", category: "Admissions", description: "Application form for new learners.", file_url: getDemoDocumentUrl(data.slug), file_size_kb: 320 },
      ]);

      // 9. Welcome announcement + news
      await supabaseAdmin.from("announcements").insert({
        school_id,
        message: `Welcome to the new ${data.name} website! Bookmark this page and follow us for updates.`,
        active: true,
      });
      await supabaseAdmin.from("news").insert({
        school_id,
        slug: "welcome",
        title: `${data.name} Launches New Website`,
        excerpt: "We are excited to launch our new digital home.",
        body: `${data.name} is proud to launch its brand new website powered by Brandbridge. Explore our academics, admissions, news and more.`,
        cover_image_url: getImageUrl("news", 0, data.slug),
        published: true,
        published_at: new Date().toISOString(),
      });

      // 10. Administrator — reuse existing auth user if the email is already registered
      let uid: string | null = null;
      const { data: created, error: uErr } = await supabaseAdmin.auth.admin.createUser({
        email: data.admin_email,
        password: data.admin_password,
        email_confirm: true,
        user_metadata: { full_name: data.admin_full_name },
      });
      if (created?.user) {
        uid = created.user.id;
      } else {
        const msg = uErr?.message ?? "";
        const alreadyExists = /already|registered|exists/i.test(msg);
        if (!alreadyExists) throw new Error(msg || "Failed to create administrator");
        // Look up existing user by email
        const { data: list, error: lErr } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });
        if (lErr) throw new Error(lErr.message);
        const existing = list.users.find((u) => u.email?.toLowerCase() === data.admin_email.toLowerCase());
        if (!existing) throw new Error("Administrator email is already registered but the user could not be located.");
        uid = existing.id;
      }
      await supabaseAdmin.from("profiles").upsert({ id: uid, full_name: data.admin_full_name });
      await supabaseAdmin.from("user_roles").insert({ user_id: uid, role: "school_admin" as any, school_id });


      // 11. Audit
      await supabaseAdmin.from("audit_logs").insert({
        school_id,
        actor_user_id: context.userId,
        action: "school.provisioned",
        entity: "schools",
        entity_id: school_id,
        details: { subdomain: data.subdomain, plan: data.subscription_tier },
      } as any);

      return {
        ok: true,
        school_id,
        slug: data.slug,
        subdomain: data.subdomain,
        preview_url: `/?school=${data.slug}`,
        admin_email: data.admin_email,
        admin_password: data.admin_password,
      };
    } catch (err: any) {
      // Best-effort rollback of the school row (cascade removes children)
      await supabaseAdmin.from("schools").delete().eq("id", school_id);
      throw new Error(err?.message ?? "Provisioning failed");
    }
  });
