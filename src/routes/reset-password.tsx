import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { SiteShell } from "@/components/site/SiteShell";
import { useSchool } from "@/lib/school-hook";
import { logPasswordEvent } from "@/lib/password-reset.functions";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Reset password" }, { name: "robots", content: "noindex" }] }),
  component: ResetPasswordPage,
});

function scorePassword(p: string) {
  const checks = {
    length: p.length >= 8,
    upper: /[A-Z]/.test(p),
    lower: /[a-z]/.test(p),
    digit: /\d/.test(p),
    special: /[^A-Za-z0-9]/.test(p),
  };
  const passed = Object.values(checks).filter(Boolean).length;
  return { checks, passed };
}

function ResetPasswordPage() {
  const s = useSchool();
  const navigate = useNavigate();
  const log = useServerFn(logPasswordEvent);
  const [ready, setReady] = useState<"checking" | "ok" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // Supabase recovery link puts a token in the URL hash and triggers PASSWORD_RECOVERY.
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady("ok");
    });
    // If already signed in via the recovery link before this effect ran:
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady((r) => (r === "checking" ? "ok" : r));
    });
    // Fallback: if no recovery event within 3s and no hash present, mark invalid.
    const t = setTimeout(() => {
      const hash = typeof window !== "undefined" ? window.location.hash : "";
      if (!hash.includes("type=recovery") && !hash.includes("access_token")) {
        setReady((r) => (r === "checking" ? "invalid" : r));
      }
    }, 3000);
    return () => {
      sub.subscription.unsubscribe();
      clearTimeout(t);
    };
  }, []);

  const strength = useMemo(() => scorePassword(password), [password]);
  const meetsPolicy = strength.passed === 5;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!meetsPolicy) return setErr("Password does not meet all requirements.");
    if (password !== confirm) return setErr("Passwords do not match.");
    setBusy(true);
    const { data, error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setErr(error.message);
      try {
        await log({ data: { action: "password_reset_failed", school_id: s.id, metadata: { reason: error.message } } });
      } catch {}
      return;
    }
    try {
      await log({
        data: {
          action: "password_reset_successful",
          school_id: s.id,
          target_user_id: data.user?.id ?? null,
          email: data.user?.email ?? null,
        },
      });
    } catch {}
    // Sign the user out so they must sign in with the new password.
    await supabase.auth.signOut();
    setDone(true);
    setTimeout(() => navigate({ to: "/auth" }), 2500);
  }

  return (
    <SiteShell>
      <section className="container-page grid place-items-center py-16">
        <div className="w-full max-w-md rounded-sm border border-border bg-card p-8">
          <p className="text-xs uppercase tracking-[0.3em] text-secondary">{s.short_name ?? s.name}</p>
          <h1 className="mt-2 font-serif text-3xl text-primary">Set a new password</h1>
          <span className="my-4 block gold-rule" />

          {ready === "checking" && <p className="text-sm text-muted-foreground">Verifying reset link…</p>}

          {ready === "invalid" && (
            <div className="space-y-4 text-sm">
              <p className="rounded-sm border border-destructive/40 bg-destructive/5 p-4 text-destructive">
                This password reset link is invalid or has expired. Reset links are valid for 15 minutes and can only be
                used once.
              </p>
              <Link to="/auth" className="text-xs uppercase tracking-widest text-accent hover:underline">
                Request a new link
              </Link>
            </div>
          )}

          {ready === "ok" && !done && (
            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="text-xs uppercase tracking-widest text-secondary">New password</label>
                <div className="mt-1 flex gap-2">
                  <input
                    type={show ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-sm border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    className="rounded-sm border border-border px-3 text-xs uppercase tracking-widest text-muted-foreground"
                  >
                    {show ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <PasswordStrength checks={strength.checks} passed={strength.passed} />

              <div>
                <label className="text-xs uppercase tracking-widest text-secondary">Confirm password</label>
                <input
                  type={show ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
                {confirm && confirm !== password && (
                  <p className="mt-1 text-xs text-destructive">Passwords do not match.</p>
                )}
              </div>

              {err && <p className="text-sm text-destructive">{err}</p>}

              <button
                disabled={busy || !meetsPolicy || password !== confirm}
                className="w-full rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
              >
                {busy ? "Updating…" : "Update password"}
              </button>
            </form>
          )}

          {done && (
            <div className="space-y-3 text-sm">
              <p className="rounded-sm border border-border bg-parchment p-4 text-primary">
                Your password has been updated successfully. Redirecting you to sign in…
              </p>
            </div>
          )}
        </div>
      </section>
    </SiteShell>
  );
}

function PasswordStrength({ checks, passed }: { checks: Record<string, boolean>; passed: number }) {
  const bars = [1, 2, 3, 4, 5];
  const color = passed <= 2 ? "bg-destructive" : passed <= 4 ? "bg-amber-500" : "bg-primary";
  const items: [keyof typeof checks, string][] = [
    ["length", "At least 8 characters"],
    ["upper", "One uppercase letter"],
    ["lower", "One lowercase letter"],
    ["digit", "One number"],
    ["special", "One special character"],
  ];
  return (
    <div className="rounded-sm border border-border bg-parchment p-3">
      <div className="flex gap-1">
        {bars.map((b) => (
          <div key={b} className={`h-1.5 flex-1 rounded-sm ${b <= passed ? color : "bg-muted"}`} />
        ))}
      </div>
      <ul className="mt-2 space-y-1 text-xs">
        {items.map(([k, label]) => (
          <li key={k} className={checks[k] ? "text-primary" : "text-muted-foreground"}>
            {checks[k] ? "✓" : "○"} {label}
          </li>
        ))}
      </ul>
    </div>
  );
}
