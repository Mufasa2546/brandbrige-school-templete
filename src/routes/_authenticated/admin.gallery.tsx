import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";
import { Trash2, Upload, Image as ImageIcon } from "lucide-react";
import { ValidatedImage } from "@/components/site/ValidatedImage";

export const Route = createFileRoute("/_authenticated/admin/gallery")({
  component: AdminGallery,
});

type Row = { id: string; image_url: string; caption: string | null; category: string | null; sort_order: number | null; created_at: string };

const SIGNED_TTL = 60 * 60 * 24 * 365 * 5; // 5 years

function AdminGallery() {
  const s = useSchool();
  const [items, setItems] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [category, setCategory] = useState("");

  async function load() {
    const { data } = await supabase
      .from("gallery_images")
      .select("id,image_url,caption,category,sort_order,created_at")
      .eq("school_id", s.id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    setItems((data as Row[]) ?? []);
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [s.id]);

  async function handleFiles(files: FileList | null) {
    if (!files || !files.length) return;
    setBusy(true); setMsg(null);
    try {
      let n = 0;
      for (const file of Array.from(files)) {
        n++;
        setProgress(`Uploading ${n}/${files.length}: ${file.name}`);
        const ext = file.name.split(".").pop() || "bin";
        const path = `${s.id}/gallery/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage.from("school-assets").upload(path, file, {
          contentType: file.type || undefined,
          upsert: false,
        });
        if (upErr) throw upErr;
        const { data: signed, error: signErr } = await supabase.storage
          .from("school-assets")
          .createSignedUrl(path, SIGNED_TTL);
        if (signErr || !signed) throw signErr ?? new Error("Could not sign URL");
        const { error: insErr } = await supabase.from("gallery_images").insert({
          school_id: s.id,
          image_url: signed.signedUrl,
          caption: caption || null,
          category: category || null,
        });
        if (insErr) throw insErr;
      }
      setProgress(null);
      setMsg(`Uploaded ${files.length} image${files.length > 1 ? "s" : ""}.`);
      setCaption(""); setCategory("");
      await load();
    } catch (e: any) {
      setMsg(e?.message ?? "Upload failed.");
    } finally {
      setBusy(false); setProgress(null);
    }
  }

  async function remove(row: Row) {
    if (!confirm("Delete this image?")) return;
    // Attempt to remove the storage object too if it's ours
    try {
      const marker = "/school-assets/";
      const idx = row.image_url.indexOf(marker);
      if (idx >= 0) {
        const pathAndQuery = row.image_url.slice(idx + marker.length);
        const path = decodeURIComponent(pathAndQuery.split("?")[0]);
        await supabase.storage.from("school-assets").remove([path]);
      }
    } catch { /* ignore storage errors */ }
    await supabase.from("gallery_images").delete().eq("id", row.id);
    setItems((prev) => prev.filter((x) => x.id !== row.id));
  }

  return (
    <div>
      <p className="text-xs uppercase tracking-[0.3em] text-secondary">Content</p>
      <h1 className="mt-2 font-serif text-4xl text-primary">Gallery</h1>
      <span className="my-4 block gold-rule" />

      <div className="rounded-sm border border-border bg-card p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block text-xs uppercase tracking-widest text-secondary">Caption (optional)</span>
            <input value={caption} onChange={(e) => setCaption(e.target.value)}
              className="w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" placeholder="Sports day 2025" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs uppercase tracking-widest text-secondary">Category (optional)</span>
            <input value={category} onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" placeholder="sports, events, campus…" />
          </label>
        </div>
        <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-sm border-2 border-dashed border-border bg-parchment/60 p-8 text-center transition-colors hover:border-accent">
          <Upload className="h-6 w-6 text-accent" />
          <span className="mt-2 font-medium text-primary">Click to upload photos</span>
          <span className="mt-1 text-xs text-muted-foreground">PNG, JPG, WEBP up to ~10MB each. Multiple files supported.</span>
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            disabled={busy}
            onChange={(e) => handleFiles(e.target.files)}
          />
        </label>
        {progress && <p className="mt-3 text-xs text-muted-foreground">{progress}</p>}
        {msg && <p className="mt-3 text-sm text-primary">{msg}</p>}
      </div>

      <div className="mt-8">
        <p className="text-xs uppercase tracking-widest text-secondary">{items.length} image{items.length === 1 ? "" : "s"}</p>
        {items.length === 0 ? (
          <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <ImageIcon className="h-4 w-4" /> No gallery images yet.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {items.map((g) => (
              <figure key={g.id} className="group relative overflow-hidden rounded-sm border border-border bg-muted">
                <ValidatedImage src={g.image_url} role="gallery" alt={g.caption ?? ""} loading="lazy" className="aspect-square w-full" />
                <button
                  onClick={() => remove(g)}
                  aria-label="Delete image"
                  className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-sm bg-background/90 text-destructive opacity-0 shadow transition-opacity group-hover:opacity-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                {(g.caption || g.category) && (
                  <figcaption className="border-t border-border bg-card px-2 py-1.5 text-xs">
                    {g.caption && <p className="truncate text-foreground">{g.caption}</p>}
                    {g.category && <p className="truncate text-muted-foreground">{g.category}</p>}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
