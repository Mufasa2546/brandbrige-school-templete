import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { SiteShell } from "@/components/site/SiteShell";
import { useSchoolOptional } from "@/lib/school-hook";
import { loadMyRoles, pickPortalHome } from "@/lib/portal";
import { activateStudent, activateParent } from "@/lib/user-mgmt.functions";
import { logPasswordEvent } from "@/lib/password-reset.functions";


const search = z.object({ redirect: z.string().optional() });

export const Route = createFileRoute("/auth")({
  validateSearch: (s) => search.parse(s),
  head: () => ({ meta: [{ title: "Sign in" }] }),
  component: AuthPage,
});

type Mode = "signin" | "forgot" | "activate_student" | "activate_parent";

function AuthPage() {
  const s = useSchoolOptional();
  const { redirect } = useSearch({ from: "/auth" });
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");

  return (
    <SiteShell>
      <section className="container-page py-16">
        <div className="mx-auto w-full max-w-md rounded-sm border border-border bg-card p-8 sm:mt-6">

          <p className="text-xs uppercase tracking-[0.3em] text-secondary">{s?.short_name ?? s?.name ?? "Brandbridge"}</p>
          <h1 className="mt-2 font-serif text-3xl text-primary">
            {mode === "signin" ? "Sign in"
              : mode === "forgot" ? "Reset your password"
              : mode === "activate_student" ? "Activate student account"
              : "Activate parent account"}
          </h1>
          <span className="my-4 block gold-rule" />

          {mode !== "forgot" && (
            <div className="mb-4 flex gap-1 rounded-sm border border-border p-1 text-xs">
              {(
                [
                  ["signin", "Sign in"],
                  ["activate_student", "Student"],
                  ["activate_parent", "Parent"],
                ] as [Mode, string][]
              ).map(([m, label]) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`flex-1 rounded-sm px-2 py-1.5 uppercase tracking-widest ${
                    mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-primary"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {mode === "signin" && (
            <SignInForm
              onForgot={() => setMode("forgot")}
              onDone={async () => {
                const roles = await loadMyRoles(s?.id ?? null);
                navigate({ to: ((redirect as string | undefined) || pickPortalHome(roles)) as any });
              }}
            />
          )}
          {mode === "forgot" && s && <ForgotForm schoolId={s.id} onBack={() => setMode("signin")} />}
          {mode === "activate_student" && s && <ActivateStudentForm schoolId={s.id} onDone={() => setMode("signin")} />}
          {mode === "activate_parent" && s && <ActivateParentForm schoolId={s.id} onDone={() => setMode("signin")} />}

          <p className="mt-6 text-xs text-muted-foreground">
            Teachers and staff: your account is created by administration. Simply sign in with the credentials issued to
            you.
          </p>
        </div>
      </section>
    </SiteShell>
  );
}

function Field({
  label,
  ...rest
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-secondary">{label}</label>
      <input
        {...rest}
        className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
    </div>
  );
}

function SignInForm({ onDone, onForgot }: { onDone: () => void; onForgot: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    // Remember Me: default is persistent (localStorage). If unchecked, clear on tab close.
    try {
      if (!remember && typeof window !== "undefined") {
        // Signal to Supabase client to not persist (best-effort; storage is localStorage by default).
        window.sessionStorage.setItem("sb-ephemeral", "1");
      }
    } catch {}
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) return setErr(error.message);
    onDone();
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      <Field label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
      <div className="flex items-center justify-between text-xs">
        <label className="flex items-center gap-2 text-muted-foreground">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          Remember me
        </label>
        <button type="button" onClick={onForgot} className="uppercase tracking-widest text-accent hover:underline">
          Forgot password?
        </button>
      </div>
      {err && <p className="text-sm text-destructive">{err}</p>}
      <button disabled={busy} className="w-full rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60">
        {busy ? "Please wait…" : "Sign in"}
      </button>
    </form>
  );
}

function ForgotForm({ schoolId, onBack }: { schoolId: string; onBack: () => void }) {
  const logEvent = useServerFn(logPasswordEvent);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const trimmed = email.trim().toLowerCase();
    // Fire and forget; never reveal existence.
    try {
      await supabase.auth.resetPasswordForEmail(trimmed, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
    } catch {}
    try {
      await logEvent({ data: { action: "password_reset_requested", school_id: schoolId, email: trimmed } });
    } catch {}
    setBusy(false);
    setDone(true);
  }
  if (done) {
    return (
      <div className="space-y-4 text-sm">
        <p className="rounded-sm border border-border bg-parchment p-4">
          If an account exists for <span className="font-medium">{email}</span>, password reset instructions have been
          sent. The link expires in 15 minutes and can only be used once.
        </p>
        <button onClick={onBack} className="text-xs uppercase tracking-widest text-accent hover:underline">
          ← Back to sign in
        </button>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Enter your registered email address and we'll send a secure reset link.
      </p>
      <Field label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      <button disabled={busy} className="w-full rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60">
        {busy ? "Sending…" : "Send reset instructions"}
      </button>
      <button type="button" onClick={onBack} className="w-full text-center text-xs uppercase tracking-widest text-muted-foreground hover:text-primary">
        ← Back to sign in
      </button>
    </form>
  );
}

function ActivateStudentForm({ schoolId, onDone }: { schoolId: string; onDone: () => void }) {
  const activate = useServerFn(activateStudent);
  const [admission, setAdmission] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setOk(null);
    if (password !== confirm) return setErr("Passwords do not match.");
    setBusy(true);
    try {
      const res = await activate({ data: { school_id: schoolId, admission_number: admission.trim(), email, password } });
      setOk(`Account created for ${res.name}. You can now sign in.`);
      setTimeout(onDone, 1200);
    } catch (e: any) {
      setErr(e.message ?? "Activation failed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Admission number" required value={admission} onChange={(e) => setAdmission(e.target.value)} />
      <Field label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <Field label="Password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
      <Field label="Confirm password" type="password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      {err && <p className="text-sm text-destructive">{err}</p>}
      {ok && <p className="text-sm text-primary">{ok}</p>}
      <button disabled={busy} className="w-full rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60">
        {busy ? "Verifying…" : "Activate account"}
      </button>
    </form>
  );
}

function ActivateParentForm({ schoolId, onDone }: { schoolId: string; onDone: () => void }) {
  const activate = useServerFn(activateParent);
  const [admission, setAdmission] = useState("");
  const [contact, setContact] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setOk(null);
    if (password !== confirm) return setErr("Passwords do not match.");
    setBusy(true);
    try {
      const res = await activate({
        data: { school_id: schoolId, admission_number: admission.trim(), contact: contact.trim(), email, password },
      });
      setOk(`Account created for ${res.name} (linked to ${res.student}). You can now sign in.`);
      setTimeout(onDone, 1500);
    } catch (e: any) {
      setErr(e.message ?? "Activation failed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Student admission number" required value={admission} onChange={(e) => setAdmission(e.target.value)} />
      <Field
        label="Parent email or phone on record"
        required
        value={contact}
        onChange={(e) => setContact(e.target.value)}
        placeholder="Must match what the school has for you"
      />
      <Field label="Sign-in email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <Field label="Password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
      <Field label="Confirm password" type="password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      {err && <p className="text-sm text-destructive">{err}</p>}
      {ok && <p className="text-sm text-primary">{ok}</p>}
      <button disabled={busy} className="w-full rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60">
        {busy ? "Verifying…" : "Activate account"}
      </button>
    </form>
  );
}
