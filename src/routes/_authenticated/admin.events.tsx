import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSchool } from "@/lib/school-hook";
import { Trash2 } from "lucide-react";
import { ValidatedImage } from "@/components/site/ValidatedImage";
import { getImageUrl } from "@/lib/image-catalog";

export const Route = createFileRoute("/_authenticated/admin/events")({
  component: EventsAdmin,
});

function EventsAdmin() {
  const s = useSchool();
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState({ title: "", description: "", starts_at: "", location: "", cover_image_url: "" });

  async function load() {
    const { data } = await supabase.from("events").select("*").eq("school_id", s.id).order("starts_at");
    setItems(data ?? []);
  }
  useEffect(() => { load(); }, [s.id]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    await supabase.from("events").insert({ school_id: s.id, ...form, cover_image_url: form.cover_image_url || getImageUrl("events", items.length, s.slug), starts_at: new Date(form.starts_at).toISOString(), published: true });
    setForm({ title: "", description: "", starts_at: "", location: "", cover_image_url: "" });
    load();
  }
  async function remove(id: string) {
    if (!confirm("Delete event?")) return;
    await supabase.from("events").delete().eq("id", id);
    load();
  }

  return (
    <div>
      <h1 className="font-serif text-3xl text-primary">Events</h1>
      <span className="my-4 block gold-rule" />
      <div className="grid gap-8 lg:grid-cols-2">
        <form onSubmit={create} className="space-y-3 rounded-sm border border-border bg-card p-6">
          <h2 className="font-serif text-xl text-primary">New event</h2>
          <TextField label="Title" value={form.title} onChange={(v)=>setForm({...form,title:v})} required />
          <TextField label="Location" value={form.location} onChange={(v)=>setForm({...form,location:v})} />
          <TextField label="Cover image URL" value={form.cover_image_url} onChange={(v)=>setForm({...form,cover_image_url:v})} />
          <div className="crest-frame aspect-[16/9] overflow-hidden rounded-sm bg-muted">
            <ValidatedImage src={form.cover_image_url || null} role="events" alt="Event cover preview" className="h-full w-full" />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-secondary">Start</label>
            <input type="datetime-local" required value={form.starts_at} onChange={(e)=>setForm({...form,starts_at:e.target.value})} className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm outline-none" />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-secondary">Description</label>
            <textarea rows={4} value={form.description} onChange={(e)=>setForm({...form,description:e.target.value})} className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" />
          </div>
          <button className="rounded-sm bg-primary px-4 py-2 text-sm text-primary-foreground">Add event</button>
        </form>
        <div className="space-y-3">
          {items.map((e) => (
            <div key={e.id} className="grid gap-3 rounded-sm border border-border bg-card p-4 sm:grid-cols-[6rem_1fr_auto] sm:items-start">
              <ValidatedImage src={e.cover_image_url} role="events" alt={e.title} className="aspect-[4/3] w-full rounded-sm" />
              <div className="min-w-0">
                <p className="font-medium text-primary">{e.title}</p>
                <p className="text-xs text-muted-foreground">{new Date(e.starts_at).toLocaleString()}{e.location?` · ${e.location}`:""}</p>
              </div>
              <button onClick={()=>remove(e.id)} className="rounded-sm border border-input p-2 text-destructive"><Trash2 className="h-4 w-4"/></button>
            </div>
          ))}
          {items.length === 0 && <p className="text-sm text-muted-foreground">No events yet.</p>}
        </div>
      </div>
    </div>
  );
}

function TextField({ label, value, onChange, required }: { label: string; value: string; onChange: (v:string)=>void; required?: boolean }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-secondary">{label}</label>
      <input value={value} onChange={(e)=>onChange(e.target.value)} required={required} className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm outline-none" />
    </div>
  );
}
