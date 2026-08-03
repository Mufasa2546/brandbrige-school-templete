import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/brandbridge/profile")({
  component: HqProfilePage,
});

function HqProfilePage() {
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      setUserId(data.user.id);
      setEmail(data.user.email ?? "");
      const { data: p } = await supabase.from("profiles").select("full_name").eq("id", data.user.id).maybeSingle();
      setFullName((p as any)?.full_name ?? "");
    })();
  }, []);

  async function save() {
    if (!userId) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").update({ full_name: fullName }).eq("id", userId);
    setSaving(false);
    setNotice(error ? error.message : "Profile updated.");
  }

  async function sendReset() {
    if (!email) return;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setNotice(error ? error.message : "Password reset link sent to your email.");
  }

  return (
    <div className="max-w-xl space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-accent">Account</p>
        <h1 className="mt-1 font-serif text-3xl text-primary">Your profile</h1>
        <p className="mt-2 text-sm text-muted-foreground">Super administrator account details.</p>
      </header>

      {notice && <p className="rounded-sm border border-border bg-card px-4 py-2 text-sm">{notice}</p>}

      <div className="space-y-4 rounded-sm border border-border bg-card p-4 md:p-6">
        <label className="block">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">Full name</span>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <label className="block">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">Email</span>
          <input value={email} readOnly className="mt-1 w-full rounded-sm border border-input bg-muted px-3 py-2 text-sm text-muted-foreground" />
        </label>
        <div className="flex flex-wrap gap-2">
          <button onClick={save} disabled={saving} className="min-h-10 rounded-sm bg-primary px-4 text-sm font-medium text-primary-foreground hover:brightness-110 disabled:opacity-60">
            {saving ? "Saving…" : "Save changes"}
          </button>
          <button onClick={sendReset} className="min-h-10 rounded-sm border border-input px-4 text-sm hover:bg-muted">
            Send password reset
          </button>
        </div>
      </div>
    </div>
  );
}
