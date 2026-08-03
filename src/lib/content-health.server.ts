import { buildGalleryRows, buildHeroImages, getDemoDocumentUrl, getImageUrl, getLogoUrl, type ImageRole } from "./image-catalog";
import type { ContentHealthReport, ContentIssue } from "./content-health.types";

type HealthInput = { schoolId: string; schoolSlug: string };

const IMAGE_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif", "image/avif", "image/svg+xml", "image/x-icon", "image/vnd.microsoft.icon"]);

export async function scanContentHealth(userSupabase: any, userId: string, input: HealthInput): Promise<ContentHealthReport> {
  await assertCanManage(userSupabase, userId, input.schoolId);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const rows = await collectResources(supabaseAdmin, input);
  const issues = await mapLimit(rows, 8, async (row) => {
    const issue = await inspectResource(row);
    return issue ? [issue] : [];
  });
  const flat = issues.flat();
  return summarize(rows.length, flat);
}

export async function repairContentHealth(userSupabase: any, userId: string, input: HealthInput) {
  await assertCanManage(userSupabase, userId, input.schoolId);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const before = await scanContentHealth(userSupabase, userId, input);
  const actions: string[] = [];

  const { data: school } = await supabaseAdmin.from("schools").select("id,name,slug,primary_color,accent_color").eq("id", input.schoolId).maybeSingle();
  const schoolName = school?.name ?? input.schoolSlug;
  const logo = getLogoUrl(schoolName, school?.primary_color, school?.accent_color);
  const favicon = getLogoUrl(schoolName, school?.accent_color, school?.primary_color);
  const heroImages = buildHeroImages(input.schoolSlug, 50);

  await supabaseAdmin.from("schools").update({
    logo_url: logo,
    favicon_url: favicon,
    login_bg_url: getImageUrl("background", 0, input.schoolSlug),
    principal_photo_url: getImageUrl("staff", 0, input.schoolSlug),
    hero_images: heroImages,
    gallery_preview: heroImages.slice(0, 6),
  }).eq("id", input.schoolId);
  actions.push("Repaired school logo, favicon, hero, background, and principal images.");

  await patchRows(supabaseAdmin, "news", input.schoolId, "cover_image_url", "news", input.schoolSlug, actions);
  await patchRows(supabaseAdmin, "events", input.schoolId, "cover_image_url", "events", input.schoolSlug, actions);
  await patchRows(supabaseAdmin, "staff", input.schoolId, "photo_url", "teachers", input.schoolSlug, actions);
  await patchRows(supabaseAdmin, "documents", input.schoolId, "file_url", "downloads", input.schoolSlug, actions, true);

  const { data: galleries } = await supabaseAdmin.from("gallery_images").select("id,image_url,sort_order").eq("school_id", input.schoolId).order("sort_order");
  const galleryRows = galleries ?? [];
  for (let i = 0; i < galleryRows.length; i++) {
    const issue = await inspectResource({ table: "gallery_images", id: galleryRows[i].id, field: "image_url", label: `Gallery image ${i + 1}`, role: "gallery", type: "image", url: galleryRows[i].image_url, replacement: getImageUrl("gallery", i, input.schoolSlug) });
    if (issue) await supabaseAdmin.from("gallery_images").update({ image_url: issue.replacement }).eq("id", galleryRows[i].id);
  }

  const targetRows = buildGalleryRows(input.schoolId, input.schoolSlug, galleryRows.length);
  if (galleryRows.length < targetRows.length) {
    await insertBatched(supabaseAdmin, "gallery_images", targetRows.slice(galleryRows.length), 500);
    actions.push(`Added ${targetRows.length - galleryRows.length} tenant-specific gallery images.`);
  } else {
    actions.push("Verified gallery image coverage.");
  }

  const after = await scanContentHealth(userSupabase, userId, input);
  return { ok: after.ok, before, after, actions, cacheBuster: Date.now() };
}

async function assertCanManage(supabase: any, userId: string, schoolId: string) {
  const { data: superAdmin } = await supabase.rpc("is_super_admin", { _user_id: userId });
  if (superAdmin) return;
  const { data, error } = await supabase.rpc("can_manage_school", { _user_id: userId, _school_id: schoolId });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: administrator access required.");
}

async function collectResources(admin: any, input: HealthInput) {
  const resources: Array<{ table: string; id: string; field: string; label: string; role: ImageRole; type: "image" | "document" | "video" | "link"; url: string | null; replacement: string }> = [];
  const [{ data: school }, { data: gallery }, { data: news }, { data: events }, { data: staff }, { data: docs }, { data: pages }] = await Promise.all([
    admin.from("schools").select("id,name,logo_url,favicon_url,hero_images,gallery_preview,principal_photo_url,login_bg_url,hero_video_url,maps_url,website,facebook_url,instagram_url,linkedin_url,youtube_url,tiktok_url,primary_color,accent_color").eq("id", input.schoolId).maybeSingle(),
    admin.from("gallery_images").select("id,image_url,caption").eq("school_id", input.schoolId),
    admin.from("news").select("id,title,cover_image_url").eq("school_id", input.schoolId),
    admin.from("events").select("id,title,cover_image_url").eq("school_id", input.schoolId),
    admin.from("staff").select("id,name,photo_url").eq("school_id", input.schoolId),
    admin.from("documents").select("id,title,file_url").eq("school_id", input.schoolId),
    admin.from("pages").select("id,title,body").eq("school_id", input.schoolId),
  ]);
  if (school) {
    resources.push({ table: "schools", id: school.id, field: "logo_url", label: "School logo", role: "logos", type: "image", url: school.logo_url, replacement: getLogoUrl(school.name, school.primary_color, school.accent_color) });
    resources.push({ table: "schools", id: school.id, field: "favicon_url", label: "Favicon", role: "logos", type: "image", url: school.favicon_url, replacement: getLogoUrl(school.name, school.accent_color, school.primary_color) });
    resources.push({ table: "schools", id: school.id, field: "principal_photo_url", label: "Principal photo", role: "staff", type: "image", url: school.principal_photo_url, replacement: getImageUrl("staff", 0, input.schoolSlug) });
    resources.push({ table: "schools", id: school.id, field: "login_bg_url", label: "Login background", role: "background", type: "image", url: school.login_bg_url, replacement: getImageUrl("background", 0, input.schoolSlug) });
    (school.hero_images ?? []).forEach((url: string, i: number) => resources.push({ table: "schools", id: school.id, field: `hero_images.${i}`, label: `Hero image ${i + 1}`, role: "hero", type: "image", url, replacement: getImageUrl("hero", i, input.schoolSlug) }));
    if (!school.hero_images?.length) resources.push({ table: "schools", id: school.id, field: "hero_images", label: "Hero banners", role: "hero", type: "image", url: null, replacement: getImageUrl("hero", 0, input.schoolSlug) });
    if (school.hero_video_url) resources.push({ table: "schools", id: school.id, field: "hero_video_url", label: "Hero video", role: "background", type: "video", url: school.hero_video_url, replacement: "" });
    for (const field of ["maps_url", "website", "facebook_url", "instagram_url", "linkedin_url", "youtube_url", "tiktok_url"] as const) {
      if (school[field]) resources.push({ table: "schools", id: school.id, field, label: field.replace(/_/g, " "), role: "map", type: "link", url: school[field], replacement: "" });
    }
  }
  (gallery ?? []).forEach((g: any, i: number) => resources.push({ table: "gallery_images", id: g.id, field: "image_url", label: g.caption || `Gallery image ${i + 1}`, role: "gallery", type: "image", url: g.image_url, replacement: getImageUrl("gallery", i, input.schoolSlug) }));
  (news ?? []).forEach((n: any, i: number) => resources.push({ table: "news", id: n.id, field: "cover_image_url", label: n.title || `News ${i + 1}`, role: "news", type: "image", url: n.cover_image_url, replacement: getImageUrl("news", i, input.schoolSlug) }));
  (events ?? []).forEach((e: any, i: number) => resources.push({ table: "events", id: e.id, field: "cover_image_url", label: e.title || `Event ${i + 1}`, role: "events", type: "image", url: e.cover_image_url, replacement: getImageUrl("events", i, input.schoolSlug) }));
  (staff ?? []).forEach((s: any, i: number) => resources.push({ table: "staff", id: s.id, field: "photo_url", label: s.name || `Staff ${i + 1}`, role: "teachers", type: "image", url: s.photo_url, replacement: getImageUrl("teachers", i, input.schoolSlug) }));
  (docs ?? []).forEach((d: any) => resources.push({ table: "documents", id: d.id, field: "file_url", label: d.title || "Download", role: "downloads", type: "document", url: d.file_url, replacement: getDemoDocumentUrl(input.schoolSlug) }));
  (pages ?? []).forEach((p: any) => extractLinks(p.body).forEach((url, i) => resources.push({ table: "pages", id: p.id, field: `body.link.${i}`, label: `${p.title} external link`, role: "downloads", type: "link", url, replacement: "" })));
  return resources;
}

async function inspectResource(row: { table: string; id: string; field: string; label: string; role: ImageRole; type: "image" | "document" | "video" | "link"; url: string | null; replacement: string }): Promise<ContentIssue | null> {
  if (!row.url?.trim()) return { ...row, kind: "missing" };
  if (isTemporaryOrPlaceholder(row.url)) return { ...row, kind: "temporary" };
  if (row.url.startsWith("/api/public/demo-document.pdf")) return null;
  const valid = await validateUrl(row.url, row.type);
  if (valid === "unsupported") return { ...row, kind: "unsupported" };
  if (!valid) return { ...row, kind: "broken" };
  return null;
}

async function validateUrl(raw: string, type: "image" | "document" | "video" | "link") {
  let url: URL;
  try { url = new URL(raw); } catch { return raw.startsWith("/") ? true : false; }
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, { method: "HEAD", redirect: "follow", signal: controller.signal });
    if (!(res.status >= 200 && res.status < 300) && res.status !== 206) return false;
    const ct = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    const len = Number(res.headers.get("content-length") || "1");
    if (Number.isFinite(len) && len <= 0) return false;
    if (type === "image") return IMAGE_TYPES.has(ct) ? true : "unsupported";
    if (type === "document") return ct.includes("pdf") || ct.includes("octet-stream") || ct.includes("application/") ? true : "unsupported";
    if (type === "video") return ct.startsWith("video/") ? true : "unsupported";
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

function isTemporaryOrPlaceholder(raw: string) {
  const u = raw.toLowerCase();
  return !u.trim() || u.includes("placeholder") || u.includes("placehold.co") || u.includes("via.placeholder") || u.includes("demo.brandbridge.local") || u.includes("localhost") || u.includes("expires=") || u.includes("x-amz-expires") || u.includes("token=") || u.includes("undefined") || u.includes("null");
}

async function patchRows(admin: any, table: string, schoolId: string, field: string, role: ImageRole, slug: string, actions: string[], document = false) {
  const { data } = await admin.from(table).select(`id,${field}`).eq("school_id", schoolId);
  let fixed = 0;
  for (let i = 0; i < (data ?? []).length; i++) {
    const row = data[i];
    const replacement = document ? getDemoDocumentUrl(slug) : getImageUrl(role, i, slug);
    const issue = await inspectResource({ table, id: row.id, field, label: `${table} ${i + 1}`, role, type: document ? "document" : "image", url: row[field], replacement });
    if (issue) {
      await admin.from(table).update({ [field]: replacement }).eq("id", row.id);
      fixed++;
    }
  }
  if (fixed) actions.push(`Repaired ${fixed} ${table} ${document ? "downloads" : "images"}.`);
}

async function insertBatched(admin: any, table: string, rows: any[], batch = 500) {
  for (let i = 0; i < rows.length; i += batch) {
    const { error } = await admin.from(table).insert(rows.slice(i, i + batch));
    if (error) throw new Error(error.message);
  }
}

function summarize(checked: number, issues: ContentIssue[]): ContentHealthReport {
  const summary = issues.reduce<Record<string, number>>((acc, issue) => {
    acc[issue.kind] = (acc[issue.kind] ?? 0) + 1;
    acc[issue.table] = (acc[issue.table] ?? 0) + 1;
    return acc;
  }, {});
  return { ok: issues.length === 0, checked, issues, summary };
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      out[index] = await fn(items[index], index);
    }
  }));
  return out;
}

function extractLinks(text: string | null) {
  if (!text) return [];
  return Array.from(text.matchAll(/https?:\/\/[^\s)"']+/g)).map((m) => m[0]);
}