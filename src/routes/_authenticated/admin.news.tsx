import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";
import { Trash2, Eye, EyeOff } from "lucide-react";
import { ValidatedImage } from "@/components/site/ValidatedImage";
import { getImageUrl } from "@/lib/image-catalog";

export const Route = createFileRoute("/_authenticated/admin/news")({
  component: NewsAdmin,
});

function NewsAdmin() {
  const s = useSchool();
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState({ title: "", slug: "", excerpt: "", body: "", cover_image_url: "" });
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    const { data } = await supabase.from("news").select("*").eq("school_id", s.id).order("created_at", { ascending: false });
    setItems(data ?? []);
  }
  useEffect(() => { load(); }, [s.id]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const slug = form.slug || form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const { error } = await supabase.from("news").insert({
      school_id: s.id,
      title: form.title,
      slug,
      excerpt: form.excerpt || null,
      body: form.body,
      cover_image_url: form.cover_image_url || getImageUrl("news", items.length, s.slug),
      published: false,
    });
    if (error) { setErr(error.message); return; }
    setForm({ title: "", slug: "", excerpt: "", body: "", cover_image_url: "" });
    load();
  }

  async function togglePublish(item: any) {
    const patch: any = { published: !item.published };
    if (!item.published) patch.published_at = new Date().toISOString();
    await supabase.from("news").update(patch).eq("id", item.id);
    load();
  }

  async function remove(id: string) {
    if (!confirm("Delete this article?")) return;
    await supabase.from("news").delete().eq("id", id);
    load();
  }

  return (
    <div>
      <h1 className="font-serif text-3xl text-primary">News</h1>
      <span className="my-4 block gold-rule" />
      <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
        <form onSubmit={create} className="space-y-3 rounded-sm border border-border bg-card p-6">
          <h2 className="font-serif text-xl text-primary">New article</h2>
          <Input label="Title" value={form.title} onChange={(v)=>setForm({...form,title:v})} required />
          <Input label="Slug (optional)" value={form.slug} onChange={(v)=>setForm({...form,slug:v})} />
          <Input label="Cover image URL" value={form.cover_image_url} onChange={(v)=>setForm({...form,cover_image_url:v})} />
          <div className="crest-frame aspect-[16/9] overflow-hidden rounded-sm bg-muted">
            <ValidatedImage src={form.cover_image_url || null} role="news" alt="News cover preview" className="h-full w-full" />
          </div>
          <Input label="Excerpt" value={form.excerpt} onChange={(v)=>setForm({...form,excerpt:v})} />
          <div>
            <label className="text-xs uppercase tracking-widest text-secondary">Body</label>
            <textarea required rows={8} value={form.body} onChange={(e)=>setForm({...form,body:e.target.value})} className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
          </div>
          {err && <p className="text-sm text-destructive">{err}</p>}
          <button className="rounded-sm bg-primary px-4 py-2 text-sm text-primary-foreground">Create draft</button>
        </form>
        <div className="space-y-3">
          <h2 className="font-serif text-xl text-primary">All articles</h2>
          {items.map((n) => (
            <div key={n.id} className="grid gap-3 rounded-sm border border-border bg-card p-4 sm:grid-cols-[6rem_1fr_auto] sm:items-center">
              <ValidatedImage src={n.cover_image_url} role="news" alt={n.title} className="aspect-[4/3] w-full rounded-sm" />
              <div className="min-w-0">
                <p className="truncate font-medium text-primary">{n.title}</p>
                <p className="text-xs text-muted-foreground">{n.published ? `Published · ${new Date(n.published_at).toLocaleDateString()}` : "Draft"}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={()=>togglePublish(n)} className="rounded-sm border border-input p-2 hover:bg-muted" title={n.published?"Unpublish":"Publish"}>
                  {n.published ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}
                </button>
                <button onClick={()=>remove(n.id)} className="rounded-sm border border-input p-2 text-destructive hover:bg-destructive/10">
                  <Trash2 className="h-4 w-4"/>
                </button>
              </div>
            </div>
          ))}
          {items.length === 0 && <p className="text-sm text-muted-foreground">No articles yet.</p>}
        </div>
      </div>
    </div>
  );
}

function Input({ label, value, onChange, required, }: { label: string; value: string; onChange: (v: string) => void; required?: boolean }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-secondary">{label}</label>
      <input value={value} onChange={(e)=>onChange(e.target.value)} required={required} className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
    </div>
  );
}
