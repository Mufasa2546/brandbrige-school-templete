export type ImageRole =
  | "hero"
  | "campus"
  | "gallery"
  | "news"
  | "events"
  | "sports"
  | "admissions"
  | "academics"
  | "teachers"
  | "students"
  | "library"
  | "laboratories"
  | "transport"
  | "boarding"
  | "clubs"
  | "school-life"
  | "downloads"
  | "background"
  | "logos"
  | "staff"
  | "classroom"
  | "cafeteria"
  | "science"
  | "computer-lab"
  | "graduation"
  | "contact"
  | "map";

const ROLE_PHOTO_IDS: Record<ImageRole, string[]> = {
  hero: ["photo-1497633762265-9d179a990aa6", "photo-1503676260728-1c00da094a0b", "photo-1509062522246-3755977927d7", "photo-1524178232363-1fb2b075b655", "photo-1517486808906-6ca8b3f04846"],
  campus: ["photo-1580582932707-520aed937b7b", "photo-1497486751825-1233686d5d80", "photo-1523050854058-8df90110c9f1", "photo-1503676260728-1c00da094a0b"],
  gallery: ["photo-1497633762265-9d179a990aa6", "photo-1503676260728-1c00da094a0b", "photo-1571260899304-425eee4c7efc", "photo-1580582932707-520aed937b7b", "photo-1588072432836-e10032774350", "photo-1523240795612-9a054b0db644", "photo-1509062522246-3755977927d7", "photo-1427504494785-3a9ca7044f45", "photo-1541339907198-e08756dedf3f", "photo-1524178232363-1fb2b075b655", "photo-1517486808906-6ca8b3f04846", "photo-1516979187457-637abb4f9353", "photo-1522661067900-ab829854a57f", "photo-1497486751825-1233686d5d80"],
  news: ["photo-1497486751825-1233686d5d80", "photo-1517486808906-6ca8b3f04846", "photo-1509062522246-3755977927d7", "photo-1524178232363-1fb2b075b655"],
  events: ["photo-1517486808906-6ca8b3f04846", "photo-1524178232363-1fb2b075b655", "photo-1541339907198-e08756dedf3f", "photo-1427504494785-3a9ca7044f45"],
  sports: ["photo-1522661067900-ab829854a57f", "photo-1509062522246-3755977927d7", "photo-1517486808906-6ca8b3f04846"],
  admissions: ["photo-1503676260728-1c00da094a0b", "photo-1497633762265-9d179a990aa6", "photo-1523240795612-9a054b0db644"],
  academics: ["photo-1509062522246-3755977927d7", "photo-1580582932707-520aed937b7b", "photo-1524178232363-1fb2b075b655"],
  teachers: ["photo-1571260899304-425eee4c7efc", "photo-1541339907198-e08756dedf3f", "photo-1516979187457-637abb4f9353"],
  students: ["photo-1523240795612-9a054b0db644", "photo-1503676260728-1c00da094a0b", "photo-1497633762265-9d179a990aa6"],
  library: ["photo-1509909756405-be0199881695", "photo-1541339907198-e08756dedf3f", "photo-1516979187457-637abb4f9353"],
  laboratories: ["photo-1581093588401-fbb62a02f120", "photo-1532094349884-543bc11b234d", "photo-1588072432836-e10032774350"],
  transport: ["photo-1544620347-c4fd4a3d5957", "photo-1570125909232-eb263c188f7e", "photo-1600320254374-ce2d293c324e"],
  boarding: ["photo-1555854877-bab0e564b8d5", "photo-1595526114035-0d45ed16cfbf", "photo-1524758631624-e2822e304c36"],
  clubs: ["photo-1516979187457-637abb4f9353", "photo-1522661067900-ab829854a57f", "photo-1541339907198-e08756dedf3f"],
  "school-life": ["photo-1523240795612-9a054b0db644", "photo-1517486808906-6ca8b3f04846", "photo-1522661067900-ab829854a57f"],
  downloads: ["photo-1516321318423-f06f85e504b3", "photo-1499750310107-5fef28a66643", "photo-1450101499163-c8848c66ca85"],
  background: ["photo-1497633762265-9d179a990aa6", "photo-1509062522246-3755977927d7", "photo-1580582932707-520aed937b7b"],
  logos: ["photo-1497633762265-9d179a990aa6"],
  staff: ["photo-1571260899304-425eee4c7efc", "photo-1541339907198-e08756dedf3f", "photo-1516979187457-637abb4f9353"],
  classroom: ["photo-1509062522246-3755977927d7", "photo-1580582932707-520aed937b7b", "photo-1497633762265-9d179a990aa6"],
  cafeteria: ["photo-1543352634-a1c51d9f1fa7", "photo-1555244162-803834f70033", "photo-1567521464027-f127ff144326"],
  science: ["photo-1532094349884-543bc11b234d", "photo-1581093588401-fbb62a02f120", "photo-1588072432836-e10032774350"],
  "computer-lab": ["photo-1516321318423-f06f85e504b3", "photo-1537432376769-00f5c2f4c8d2", "photo-1498050108023-c5249f4df085"],
  graduation: ["photo-1523050854058-8df90110c9f1", "photo-1588072432836-e10032774350", "photo-1523580494863-6f3031224c94"],
  contact: ["photo-1580582932707-520aed937b7b", "photo-1497486751825-1233686d5d80"],
  map: ["photo-1524661135-423995f22d0b", "photo-1502920917128-1aa500764cbd"],
};

const VALIDATED_BAD_IDS = new Set(["photo-1523050854058-8df90110c9f1", "photo-1581093458791-9d15482442f6"]);

function safePhotoIds(role: ImageRole): string[] {
  const ids = ROLE_PHOTO_IDS[role] ?? ROLE_PHOTO_IDS.gallery;
  const filtered = ids.filter((id) => !VALIDATED_BAD_IDS.has(id));
  return filtered.length ? filtered : ROLE_PHOTO_IDS.gallery.filter((id) => !VALIDATED_BAD_IDS.has(id));
}

export function getImageUrl(role: ImageRole, index = 0, tenantSlug = "school", width = 1600): string {
  const ids = safePhotoIds(role);
  const id = ids[Math.abs(index) % ids.length];
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85&crop=entropy&bb=${encodeURIComponent(tenantSlug)}-${role}-${index}`;
}

export function getFallbackImageUrl(role: ImageRole = "gallery"): string {
  return getImageUrl(role, 0, "brandbridge-fallback");
}

export function buildHeroImages(tenantSlug: string, count = 50): string[] {
  return Array.from({ length: count }, (_, i) => getImageUrl("hero", i, tenantSlug, 1800));
}

function hexLuminance(hex: string): number {
  const h = hex.replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "0").slice(0, 6);
  const r = parseInt(n.slice(0, 2), 16) / 255;
  const g = parseInt(n.slice(2, 4), 16) / 255;
  const b = parseInt(n.slice(4, 6), 16) / 255;
  const lin = (v: number) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
function contrastRatio(a: string, b: string): number {
  const la = hexLuminance(a);
  const lb = hexLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
export function getLogoUrl(name: string, primary = "0b2340", accent = "c8a24b"): string {
  const cleanPrimary = (primary.replace("#", "") || "0b2340").padEnd(6, "0").slice(0, 6);
  let cleanAccent = (accent.replace("#", "") || "c8a24b").padEnd(6, "0").slice(0, 6);
  // Ensure legible contrast between background (primary) and text (accent).
  if (contrastRatio(cleanPrimary, cleanAccent) < 3.5) {
    cleanAccent = hexLuminance(cleanPrimary) < 0.4 ? "ffffff" : "0b2340";
  }
  const label = (name || "School").trim() || "School";
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(label)}&background=${cleanPrimary}&color=${cleanAccent}&bold=true&format=svg&size=256`;
}

export function getDemoDocumentUrl(slug = "school"): string {
  return `/api/public/demo-document.pdf?tenant=${encodeURIComponent(slug)}`;
}

export const DEMO_GALLERY_TARGETS: { category: string; role: ImageRole; count: number }[] = [
  { category: "Hero", role: "hero", count: 50 },
  { category: "Gallery", role: "gallery", count: 100 },
  { category: "Classroom", role: "classroom", count: 50 },
  { category: "Laboratory", role: "laboratories", count: 50 },
  { category: "Sports", role: "sports", count: 50 },
  { category: "Library", role: "library", count: 50 },
  { category: "Student Activity", role: "students", count: 50 },
  { category: "Teacher", role: "teachers", count: 50 },
  { category: "Events", role: "events", count: 30 },
  { category: "Boarding", role: "boarding", count: 20 },
  { category: "Bus", role: "transport", count: 20 },
  { category: "Cafeteria", role: "cafeteria", count: 20 },
  { category: "Science", role: "science", count: 20 },
  { category: "Computer Lab", role: "computer-lab", count: 20 },
  { category: "Graduation", role: "graduation", count: 20 },
];

export function buildGalleryRows(schoolId: string, tenantSlug: string, startOrder = 0) {
  const rows: { school_id: string; image_url: string; caption: string; category: string; sort_order: number }[] = [];
  let sort = startOrder;
  for (const target of DEMO_GALLERY_TARGETS) {
    for (let i = 0; i < target.count; i++) {
      rows.push({
        school_id: schoolId,
        image_url: getImageUrl(target.role, i, tenantSlug, 1400),
        caption: `${target.category} ${i + 1}`,
        category: target.category,
        sort_order: sort++,
      });
    }
  }
  return rows;
}