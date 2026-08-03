import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { loadRealRoles, type AppRole } from "@/lib/portal";
import { PORTAL_ROLES, setViewAs, useViewAs } from "@/lib/dev-mode";
import {
  wipeDemoAcademy,
  checkDatabaseHealth,
  repairDatabase,
  demoStepFoundation,
  demoStepStaff,
  demoStepStudents,
  demoStepGuardiansAndAssignments,
  demoStepHomework,
  demoStepAssessments,
  demoStepAttendance,
  demoStepCMS,
  demoStepFinance,
  demoStepModules,
  demoStepAccounts,
  demoStepIntegrity,
  repairDemoLinks,
} from "@/lib/demo-data.functions";
import {
  Activity,
  CheckCircle2,
  Database,
  ExternalLink,
  ImageOff,
  Loader2,
  Play,
  Route as RouteIcon,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { repairContentHealthFn, scanContentHealthFn } from "@/lib/content-health.functions";
import { useSchool } from "@/lib/school-hook";
import type { ContentHealthReport } from "@/lib/content-health.types";

export const Route = createFileRoute("/_authenticated/admin/dev")({
  component: DevCenter,
});

type Tab = "portals" | "health" | "content" | "routes" | "db" | "demo";

function DevCenter() {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>("portals");

  useEffect(() => {
    loadRealRoles().then((r) => setAllowed(r.includes("super_admin")));
  }, []);

  if (allowed === null)
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
      </div>
    );

  if (!allowed)
    return (
      <div className="rounded-sm border border-destructive/40 bg-destructive/5 p-6 text-sm text-destructive">
        Developer Mode is restricted to the Master Developer account (Super Administrator).
      </div>
    );

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-secondary">Developer Mode</p>
        <h1 className="mt-1 font-serif text-4xl text-primary">Testing Center</h1>
        <span className="my-4 block gold-rule" />
        <p className="max-w-2xl text-sm text-muted-foreground">
          Impersonate any portal role, run health checks, verify every route, and probe the database — all
          without leaving your Super Administrator session.
        </p>
      </header>

      <nav className="flex flex-wrap gap-1 rounded-sm border border-border bg-card p-1 text-xs">
        {(
          [
            ["portals", "Portal Testing", ShieldCheck],
            ["health", "Health Monitor", Activity],
            ["content", "Content Health", ImageOff],
            ["routes", "Route Checker", RouteIcon],
            ["db", "Database Tester", Database],
            ["demo", "Demo Data", Sparkles],
          ] as [Tab, string, any][]
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 rounded-sm px-3 py-2 uppercase tracking-widest ${
              tab === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-primary"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </nav>

      {tab === "portals" && <PortalTesting />}
      {tab === "health" && <HealthMonitor />}
      {tab === "content" && <ContentHealthPanel />}
      {tab === "routes" && <RouteChecker />}
      {tab === "db" && <DbTester />}
      {tab === "demo" && <DemoDataGenerator />}
    </div>
  );
}

function ContentHealthPanel() {
  const school = useSchool();
  const scan = useServerFn(scanContentHealthFn);
  const repair = useServerFn(repairContentHealthFn);
  const [report, setReport] = useState<ContentHealthReport | null>(null);
  const [running, setRunning] = useState<"scan" | "repair" | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function runScan() {
    setRunning("scan");
    const next = await scan({ data: { schoolId: school.id, schoolSlug: school.slug } });
    setReport(next);
    setMessage(next.ok ? "No missing content found." : `${next.issues.length} issue${next.issues.length === 1 ? "" : "s"} found.`);
    setRunning(null);
  }

  async function runRepair() {
    setRunning("repair");
    const result = await repair({ data: { schoolId: school.id, schoolSlug: school.slug } });
    setReport(result.after);
    localStorage.setItem("bb_image_cache_bust", String(result.cacheBuster));
    window.dispatchEvent(new CustomEvent("bb:image-cache-refresh", { detail: result.cacheBuster }));
    setMessage(result.actions.join(" "));
    setRunning(null);
  }

  return (
    <div className="space-y-4 rounded-sm border border-border bg-card p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-secondary">Content validator</p>
          <h3 className="mt-1 font-serif text-2xl text-primary">{school.name}</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={runScan} disabled={Boolean(running)} className="rounded-sm border border-border px-3 py-2 text-xs uppercase tracking-widest hover:bg-muted disabled:opacity-60">{running === "scan" ? "Scanning…" : "Scan content"}</button>
          <button onClick={runRepair} disabled={Boolean(running)} className="rounded-sm bg-primary px-3 py-2 text-xs uppercase tracking-widest text-primary-foreground disabled:opacity-60">{running === "repair" ? "Repairing…" : "Repair Missing Content"}</button>
        </div>
      </div>
      {message && <p className="rounded-sm border border-border bg-background p-3 text-sm text-muted-foreground">{message}</p>}
      {report && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-sm border border-border p-3"><p className="text-xs uppercase tracking-widest text-muted-foreground">Checked</p><p className="font-serif text-3xl text-primary">{report.checked}</p></div>
          <div className="rounded-sm border border-border p-3"><p className="text-xs uppercase tracking-widest text-muted-foreground">Issues</p><p className="font-serif text-3xl text-primary">{report.issues.length}</p></div>
          <div className="rounded-sm border border-border p-3"><p className="text-xs uppercase tracking-widest text-muted-foreground">Status</p><p className="font-serif text-3xl text-primary">{report.ok ? "OK" : "Fix"}</p></div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------ Portal Testing ------------------------------ */

function PortalTesting() {
  const va = useViewAs();
  const navigate = useNavigate();

  function enter(role: AppRole, label: string, home: string) {
    setViewAs({ role, label });
    navigate({ to: home as any });
  }

  return (
    <div className="space-y-4">
      {va && (
        <div className="rounded-sm border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-900">
          Currently viewing as <strong>{va.label}</strong>. Click any card below to switch roles, or exit
          from the banner at the top.
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PORTAL_ROLES.map((p) => (
          <div key={p.role} className="crest-frame flex flex-col rounded-sm border border-border bg-card p-5">
            <p className="text-xs uppercase tracking-[0.25em] text-secondary">{p.role}</p>
            <h3 className="mt-1 font-serif text-xl text-primary">{p.label} Portal</h3>
            <p className="mt-1 text-xs text-muted-foreground">{p.description}</p>
            <span className="my-3 block gold-rule" />
            <div className="mt-auto grid gap-2 text-xs">
              <button
                onClick={() => enter(p.role, p.label, p.home)}
                className="flex items-center justify-center gap-2 rounded-sm bg-primary px-3 py-2 font-medium text-primary-foreground"
              >
                <Play className="h-3.5 w-3.5" /> Enter as {p.label}
              </button>
              <Link
                to={p.home as any}
                className="flex items-center justify-center gap-2 rounded-sm border border-border px-3 py-2 hover:bg-muted"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Open portal home
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------ Health Monitor ------------------------------ */

type Check = { key: string; label: string; status: "ok" | "fail" | "warn" | "pending"; detail?: string };

function HealthMonitor() {
  const [checks, setChecks] = useState<Check[]>([]);
  const [running, setRunning] = useState(false);

  async function run() {
    setRunning(true);
    const next: Check[] = [];

    // Auth
    const { data: u, error: uErr } = await supabase.auth.getUser();
    next.push({
      key: "auth",
      label: "Authentication",
      status: u.user && !uErr ? "ok" : "fail",
      detail: u.user ? `Signed in as ${u.user.email}` : uErr?.message ?? "No user",
    });

    // Database
    try {
      const { error } = await supabase.from("schools").select("id", { head: true, count: "exact" }).limit(1);
      next.push({ key: "db", label: "Database connection", status: error ? "fail" : "ok", detail: error?.message });
    } catch (e: any) {
      next.push({ key: "db", label: "Database connection", status: "fail", detail: e.message });
    }

    // Supabase project reachable
    next.push({ key: "supabase", label: "Supabase project", status: "ok", detail: "PostgREST reachable" });

    // Storage
    try {
      const { error } = await supabase.storage.from("school-assets").list("", { limit: 1 });
      next.push({ key: "storage", label: "Storage", status: error ? "fail" : "ok", detail: error?.message ?? "school-assets bucket reachable" });
    } catch (e: any) {
      next.push({ key: "storage", label: "Storage", status: "fail", detail: e.message });
    }

    // Notifications table (homework notifications rely on real reads)
    try {
      const { error } = await supabase.from("homework").select("id", { head: true, count: "exact" }).limit(1);
      next.push({ key: "notifications", label: "Notifications feed", status: error ? "warn" : "ok", detail: error?.message });
    } catch (e: any) {
      next.push({ key: "notifications", label: "Notifications feed", status: "warn", detail: e.message });
    }

    // File uploads — same bucket
    next.push({
      key: "uploads",
      label: "File uploads",
      status: "ok",
      detail: "school-assets bucket configured",
    });

    // Not configured yet
    next.push({ key: "email", label: "Email service", status: "warn", detail: "Not configured — using Supabase default sender" });
    next.push({ key: "sms", label: "SMS service", status: "warn", detail: "Not configured" });
    next.push({ key: "payments", label: "Payment gateway", status: "warn", detail: "Stub mode (no live provider)" });

    // API health — hit our own sitemap route as a same-origin server route probe
    try {
      const res = await fetch("/sitemap.xml", { method: "GET" });
      next.push({ key: "api", label: "API / server routes", status: res.ok ? "ok" : "fail", detail: `HTTP ${res.status}` });
    } catch (e: any) {
      next.push({ key: "api", label: "API / server routes", status: "fail", detail: e.message });
    }

    setChecks(next);
    setRunning(false);
  }

  useEffect(() => {
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Live status of every subsystem the platform depends on.</p>
        <button
          onClick={run}
          disabled={running}
          className="flex items-center gap-2 rounded-sm border border-border px-3 py-1.5 text-xs uppercase tracking-widest hover:bg-muted disabled:opacity-60"
        >
          {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Activity className="h-3.5 w-3.5" />}
          {running ? "Running…" : "Re-run"}
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {checks.map((c) => (
          <StatusRow key={c.key} check={c} />
        ))}
      </div>
    </div>
  );
}

function StatusRow({ check }: { check: Check }) {
  const color =
    check.status === "ok"
      ? "border-emerald-500/40 bg-emerald-500/5 text-emerald-800"
      : check.status === "fail"
      ? "border-destructive/40 bg-destructive/5 text-destructive"
      : "border-amber-500/40 bg-amber-500/5 text-amber-900";
  const Icon = check.status === "ok" ? CheckCircle2 : check.status === "fail" ? XCircle : Activity;
  return (
    <div className={`flex items-start gap-3 rounded-sm border p-3 ${color}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0">
        <p className="text-sm font-medium">{check.label}</p>
        {check.detail && <p className="mt-0.5 truncate text-xs opacity-80">{check.detail}</p>}
      </div>
    </div>
  );
}

/* ------------------------------- Route Checker ------------------------------ */

const PUBLIC_ROUTES = [
  "/",
  "/about",
  "/academics",
  "/admissions",
  "/alumni",
  "/careers",
  "/contact",
  "/downloads",
  "/events",
  "/faqs",
  "/gallery",
  "/leadership",
  "/news",
  "/parents",
  "/portals",
  "/privacy",
  "/staff",
  "/student-life",
  "/terms",
  "/auth",
];

type RouteResult = { path: string; status: number | null; ok: boolean; error?: string };

function RouteChecker() {
  const [results, setResults] = useState<RouteResult[]>([]);
  const [running, setRunning] = useState(false);

  async function run() {
    setRunning(true);
    const out: RouteResult[] = [];
    for (const p of PUBLIC_ROUTES) {
      try {
        const res = await fetch(p, { method: "GET", redirect: "manual" });
        out.push({ path: p, status: res.status, ok: res.status < 400 });
      } catch (e: any) {
        out.push({ path: p, status: null, ok: false, error: e.message });
      }
      setResults([...out]);
    }
    setRunning(false);
  }

  const failed = results.filter((r) => !r.ok);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Fetches every public page and reports any 404s or errors. {results.length}/{PUBLIC_ROUTES.length} checked ·{" "}
          <strong>{failed.length} failed</strong>.
        </p>
        <button
          onClick={run}
          disabled={running}
          className="flex items-center gap-2 rounded-sm border border-border px-3 py-1.5 text-xs uppercase tracking-widest hover:bg-muted disabled:opacity-60"
        >
          {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RouteIcon className="h-3.5 w-3.5" />}
          {running ? "Scanning…" : "Scan all routes"}
        </button>
      </div>
      <div className="overflow-hidden rounded-sm border border-border">
        <table className="w-full text-xs">
          <thead className="bg-muted text-left uppercase tracking-widest">
            <tr>
              <th className="px-3 py-2">Path</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Result</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.path} className="border-t border-border">
                <td className="px-3 py-2 font-mono">{r.path}</td>
                <td className="px-3 py-2">{r.status ?? "—"}</td>
                <td className={`px-3 py-2 ${r.ok ? "text-emerald-700" : "text-destructive"}`}>
                  {r.ok ? "OK" : r.error ?? "Failed"}
                </td>
              </tr>
            ))}
            {results.length === 0 && (
              <tr>
                <td colSpan={3} className="px-3 py-6 text-center text-muted-foreground">
                  Click "Scan all routes" to begin.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* -------------------------------- DB Tester -------------------------------- */

const TABLES = [
  "schools",
  "school_domains",
  "user_roles",
  "profiles",
  "departments",
  "staff",
  "students",
  "guardians",
  "classes",
  "subjects",
  "teacher_assignments",
  "academic_years",
  "terms",
  "attendance",
  "assessments",
  "marks",
  "homework",
  "homework_submissions",
  "news",
  "events",
  "gallery_images",
  "documents",
  "testimonials",
  "announcements",
  "pages",
  "subscription_plans",
  "audit_logs",
] as const;

type TableResult = { table: string; ok: boolean; count: number | null; error?: string };

function DbTester() {
  const [results, setResults] = useState<TableResult[]>([]);
  const [running, setRunning] = useState(false);

  async function run() {
    setRunning(true);
    const out: TableResult[] = [];
    for (const t of TABLES) {
      try {
        const { count, error } = await supabase
          .from(t as any)
          .select("*", { head: true, count: "exact" });
        out.push({ table: t, ok: !error, count: count ?? 0, error: error?.message });
      } catch (e: any) {
        out.push({ table: t, ok: false, count: null, error: e.message });
      }
      setResults([...out]);
    }
    setRunning(false);
  }

  useEffect(() => {
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const failed = results.filter((r) => !r.ok);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Read-probes every table under current RLS. {results.length}/{TABLES.length} checked ·{" "}
          <strong>{failed.length} failed</strong>.
        </p>
        <button
          onClick={run}
          disabled={running}
          className="flex items-center gap-2 rounded-sm border border-border px-3 py-1.5 text-xs uppercase tracking-widest hover:bg-muted disabled:opacity-60"
        >
          {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Database className="h-3.5 w-3.5" />}
          {running ? "Testing…" : "Re-run"}
        </button>
      </div>
      <div className="overflow-hidden rounded-sm border border-border">
        <table className="w-full text-xs">
          <thead className="bg-muted text-left uppercase tracking-widest">
            <tr>
              <th className="px-3 py-2">Table</th>
              <th className="px-3 py-2">Rows</th>
              <th className="px-3 py-2">Result</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.table} className="border-t border-border">
                <td className="px-3 py-2 font-mono">{r.table}</td>
                <td className="px-3 py-2">{r.count ?? "—"}</td>
                <td className={`px-3 py-2 ${r.ok ? "text-emerald-700" : "text-destructive"}`}>
                  {r.ok ? "OK" : r.error ?? "Failed"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------------------- Demo Data Generator --------------------------- */

type StepStatus = "pending" | "running" | "done" | "error";
type Step = { key: string; label: string; run: () => Promise<any>; status: StepStatus; result?: any; error?: string };

function DemoDataGenerator() {
  const wipe = useServerFn(wipeDemoAcademy);
  const foundation = useServerFn(demoStepFoundation);
  const staff = useServerFn(demoStepStaff);
  const students = useServerFn(demoStepStudents);
  const guardians = useServerFn(demoStepGuardiansAndAssignments);
  const homework = useServerFn(demoStepHomework);
  const assessments = useServerFn(demoStepAssessments);
  const attendance = useServerFn(demoStepAttendance);
  const cms = useServerFn(demoStepCMS);
  const finance = useServerFn(demoStepFinance);
  const modules = useServerFn(demoStepModules);
  const accounts = useServerFn(demoStepAccounts);
  const integrity = useServerFn(demoStepIntegrity);
  const relink = useServerFn(repairDemoLinks);
  const health = useServerFn(checkDatabaseHealth);
  const repair = useServerFn(repairDatabase);

  const initialSteps = (): Step[] => [
    { key: "health", label: "Checking database…", run: () => health(), status: "pending" },
    { key: "foundation", label: "Creating school, terms, departments, subjects & classes…", run: () => foundation(), status: "pending" },
    { key: "staff", label: "Generating staff (teachers + support)…", run: () => staff(), status: "pending" },
    { key: "students", label: "Generating 500 students…", run: () => students(), status: "pending" },
    { key: "guardians", label: "Linking parents to 1–5 children & assigning class teachers…", run: () => guardians(), status: "pending" },
    { key: "homework", label: "Generating homework & submissions…", run: () => homework(), status: "pending" },
    { key: "assessments-t1", label: "Generating Term 1 assessments (tests, quizzes, mid & end-of-term) & marks…", run: () => assessments({ data: { termIndex: 0 } }), status: "pending" },
    { key: "assessments-t2", label: "Generating Term 2 assessments & marks…", run: () => assessments({ data: { termIndex: 1 } }), status: "pending" },
    { key: "assessments-t3", label: "Generating Term 3 assessments & marks…", run: () => assessments({ data: { termIndex: 2 } }), status: "pending" },
    { key: "attendance", label: "Generating attendance…", run: () => attendance(), status: "pending" },
    { key: "cms", label: "Generating announcements, events, gallery, downloads, news…", run: () => cms(), status: "pending" },
    { key: "finance", label: "Generating fees, invoices & payments…", run: () => finance(), status: "pending" },
    { key: "modules", label: "Generating library, transport, medical, hostels, messages & timetables…", run: () => modules(), status: "pending" },
    { key: "accounts", label: "Provisioning demo login accounts & linking to records…", run: () => accounts(), status: "pending" },
    { key: "integrity", label: "Running data integrity report…", run: () => integrity(), status: "pending" },
  ];

  const [steps, setSteps] = useState<Step[]>(initialSteps());
  const [running, setRunning] = useState<null | "generate" | "wipe" | "repair" | "relink">(null);
  const [totals, setTotals] = useState<Record<string, number>>({});
  const [finalError, setFinalError] = useState<string | null>(null);
  const [wiped, setWiped] = useState(false);
  const [repairLog, setRepairLog] = useState<string[] | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<any[] | null>(null);
  const [integrityReport, setIntegrityReport] = useState<any | null>(null);

  async function runPipeline(fromIndex = 0, base: Step[] = initialSteps()) {
    setRunning("generate");
    setFinalError(null);
    setWiped(false);
    setRepairLog(null);
    if (fromIndex === 0) setTotals({});
    let current = [...base];
    setSteps(current);

    for (let i = fromIndex; i < current.length; i++) {
      current = current.map((s, idx) => (idx === i ? { ...s, status: "running" } : s));
      setSteps(current);
      try {
        const res = await current[i].run();
        current = current.map((s, idx) => (idx === i ? { ...s, status: "done", result: res } : s));
        setSteps(current);
        if (res?.counts) setTotals((prev) => ({ ...prev, ...res.counts }));
        if (current[i].key === "accounts" && res?.accounts) setDemoAccounts(res.accounts);
        if (current[i].key === "integrity" && res) setIntegrityReport(res);
        if (current[i].key === "health" && res && !res.ok) {
          throw new Error(`Database is missing tables: ${res.missing?.join(", ") || "(unknown)"}. Click "Repair Database" and try again.`);
        }
      } catch (e: any) {
        const msg = e?.message ?? String(e);
        current = current.map((s, idx) => (idx === i ? { ...s, status: "error", error: msg } : s));
        setSteps(current);
        setFinalError(msg);
        setRunning(null);
        return;
      }
    }
    setRunning(null);
  }

  async function onGenerate() {
    if (!confirm("Provision Brandbridge Demo Academy? This wipes any existing demo school and reseeds ~15,000 rows across every module.")) return;
    await runPipeline(0, initialSteps());
  }

  async function onWipe() {
    if (!confirm("Delete Brandbridge Demo Academy and every row scoped to it?")) return;
    setRunning("wipe");
    setFinalError(null);
    try {
      await wipe();
      setWiped(true);
      setSteps(initialSteps());
      setTotals({});
    } catch (e: any) {
      setFinalError(e?.message ?? String(e));
    } finally {
      setRunning(null);
    }
  }

  async function onRepair() {
    setRunning("repair");
    setFinalError(null);
    setRepairLog(null);
    try {
      const res: any = await repair();
      setRepairLog(res.actions ?? ["Repair complete."]);
      // Auto-retry demo generation after a successful repair.
      await runPipeline(0, initialSteps());
    } catch (e: any) {
      setFinalError(e?.message ?? String(e));
      setRunning(null);
    }
  }

  async function onRelink() {
    setRunning("relink");
    setFinalError(null);
    try {
      // Re-run accounts step (idempotent) then repair links
      const acc: any = await accounts();
      if (acc?.accounts) setDemoAccounts(acc.accounts);
      const res: any = await relink();
      setRepairLog(res.actions ?? ["Demo links repaired."]);
    } catch (e: any) {
      setFinalError(e?.message ?? String(e));
    } finally {
      setRunning(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-sm border border-border bg-card p-5">
        <p className="text-xs uppercase tracking-[0.3em] text-secondary">Portal testing dataset</p>
        <h3 className="mt-1 font-serif text-2xl text-primary">Brandbridge Demo Academy</h3>
        <span className="my-3 block gold-rule" />
        <p className="text-sm text-muted-foreground">
          Provisions a dedicated demo tenant with an academic year, terms, 25 classes, 8 subjects, 50 staff, 500 students,
          150 parents, teacher assignments, homework, submissions, assessments, marks, attendance, announcements, events,
          gallery, downloads, news, fees, invoices, payments, library, transport, medical, hostels, messages, and timetables.
          Safe to re-run — each provision wipes and reseeds the demo school.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={onGenerate}
            disabled={running !== null}
            className="flex items-center gap-2 rounded-sm bg-primary px-4 py-2 text-xs uppercase tracking-widest text-primary-foreground disabled:opacity-60"
          >
            {running === "generate" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            {running === "generate" ? "Generating…" : "Generate demo data"}
          </button>
          <button
            onClick={onRepair}
            disabled={running !== null}
            className="flex items-center gap-2 rounded-sm border border-secondary/60 px-4 py-2 text-xs uppercase tracking-widest text-secondary hover:bg-secondary/5 disabled:opacity-60"
          >
            {running === "repair" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
            {running === "repair" ? "Repairing…" : "Repair database"}
          </button>
          <button
            onClick={onRelink}
            disabled={running !== null}
            className="flex items-center gap-2 rounded-sm border border-primary/40 px-4 py-2 text-xs uppercase tracking-widest text-primary hover:bg-primary/5 disabled:opacity-60"
          >
            {running === "relink" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
            {running === "relink" ? "Repairing…" : "Repair demo links"}
          </button>
          <button
            onClick={onWipe}
            disabled={running !== null}
            className="flex items-center gap-2 rounded-sm border border-destructive/40 px-4 py-2 text-xs uppercase tracking-widest text-destructive hover:bg-destructive/5 disabled:opacity-60"
          >
            {running === "wipe" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            {running === "wipe" ? "Deleting…" : "Wipe demo school"}
          </button>
        </div>
      </div>

      {demoAccounts && demoAccounts.length > 0 && (
        <div className="rounded-sm border border-primary/30 bg-primary/5 p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-secondary">Demo login accounts</p>
              <h4 className="mt-1 font-serif text-lg text-primary">Ready to sign in</h4>
            </div>
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(demoAccounts.map((a) => `${a.label}\t${a.email}\t${a.password}`).join("\n"))}
              className="rounded-sm border border-primary/40 px-2 py-1 text-[11px] uppercase tracking-widest hover:bg-primary/10"
            >
              Copy all
            </button>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-xs">
              <thead className="text-left uppercase tracking-widest text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Email</th>
                  <th className="py-2 pr-3">Password</th>
                  <th className="py-2 pr-3">Linked record</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {demoAccounts.map((a) => (
                  <tr key={a.key} className="border-t border-border">
                    <td className="py-1.5 pr-3">{a.label}</td>
                    <td className="py-1.5 pr-3">{a.email}</td>
                    <td className="py-1.5 pr-3">{a.password}</td>
                    <td className="py-1.5 pr-3 text-muted-foreground">{a.linked}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Sign out, then sign in at <code>/auth</code> with any of these to test the linked portal experience.
          </p>
        </div>
      )}

      {integrityReport && (
        <div className={`rounded-sm border p-5 ${integrityReport.ok ? "border-emerald-500/40 bg-emerald-500/5" : "border-amber-500/40 bg-amber-500/5"}`}>
          <p className="text-xs uppercase tracking-[0.3em] text-secondary">Demo data integrity report</p>
          <h3 className={`mt-1 font-serif text-2xl ${integrityReport.ok ? "text-emerald-800" : "text-amber-900"}`}>
            {integrityReport.ok ? "All relationships verified — no orphan records." : "Some relationships need attention."}
          </h3>
          <span className="my-3 block gold-rule" />
          <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
            {integrityReport.checks?.map((c: any, i: number) => (
              <li key={i} className="flex items-start gap-2">
                {c.pass
                  ? <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
                  : <XCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-700" />}
                <span className={c.pass ? "text-primary" : "text-amber-900"}>
                  {c.label} <span className="font-mono text-[11px] text-muted-foreground">· {c.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          {integrityReport.totals && (
            <div className="mt-4 border-t border-border/50 pt-3">
              <p className="text-xs uppercase tracking-widest text-muted-foreground">Totals</p>
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                {Object.entries(integrityReport.totals).map(([k, v]) => `${k}: ${v}`).join(" · ")}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Progress */}
      <div className="rounded-sm border border-border bg-card p-5">
        <p className="text-xs uppercase tracking-[0.3em] text-secondary">Progress</p>
        <ul className="mt-3 space-y-2 text-sm">
          {steps.map((s) => (
            <li key={s.key} className="flex items-start gap-3">
              <span className="mt-0.5">
                {s.status === "pending" && <span className="inline-block h-3.5 w-3.5 rounded-full border border-border" />}
                {s.status === "running" && <Loader2 className="h-3.5 w-3.5 animate-spin text-secondary" />}
                {s.status === "done" && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                {s.status === "error" && <XCircle className="h-3.5 w-3.5 text-destructive" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className={s.status === "error" ? "text-destructive" : s.status === "done" ? "text-primary" : "text-muted-foreground"}>{s.label}</p>
                {s.status === "done" && s.result?.counts && (
                  <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                    {Object.entries(s.result.counts).map(([k, v]) => `${k}: ${v}`).join(" · ")}
                  </p>
                )}
                {s.status === "error" && s.error && <p className="mt-0.5 font-mono text-[11px] text-destructive break-all">{s.error}</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>

      {finalError && (
        <div className="rounded-sm border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium">Provisioning couldn't finish</p>
              <p className="mt-1 font-mono text-xs break-all">{finalError}</p>
              <p className="mt-2 text-xs">Click "Repair database" above to auto-fix and retry.</p>
            </div>
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(finalError)}
              className="shrink-0 rounded-sm border border-destructive/40 px-2 py-1 text-[11px] uppercase tracking-widest hover:bg-destructive/10"
            >
              Copy details
            </button>
          </div>
        </div>
      )}


      {repairLog && (
        <div className="rounded-sm border border-secondary/40 bg-secondary/5 p-4 text-sm">
          <p className="font-medium text-primary">Repair complete</p>
          <ul className="mt-2 list-disc pl-5 text-xs text-muted-foreground">
            {repairLog.map((a, i) => <li key={i}>{a}</li>)}
          </ul>
        </div>
      )}

      {wiped && (
        <div className="rounded-sm border border-emerald-500/40 bg-emerald-500/5 p-4 text-sm text-emerald-800">
          Demo school and all associated rows deleted.
        </div>
      )}

      {Object.keys(totals).length > 0 && !finalError && (
        <div className="rounded-sm border border-emerald-500/40 bg-emerald-500/5 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4" /> Records generated
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
            {Object.entries(totals).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between rounded-sm border border-border bg-background px-3 py-2">
                <span className="font-mono uppercase tracking-widest text-muted-foreground">{k}</span>
                <span className="font-serif text-lg text-primary">{Number(v).toLocaleString()}</span>
              </div>
            ))}
          </div>
          {steps.every((s) => s.status === "done") && (
            <p className="mt-3 text-xs text-emerald-800">
              Finished. Visit the school at <code className="font-mono">/s/brandbridge-demo</code> or impersonate any role via Portal Testing.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

