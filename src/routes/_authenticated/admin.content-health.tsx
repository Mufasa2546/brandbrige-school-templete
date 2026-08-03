import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, ImageOff, Loader2, RefreshCw, Wrench } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useSchool } from "@/lib/school-hook";
import { repairContentHealthFn, scanContentHealthFn } from "@/lib/content-health.functions";
import type { ContentHealthReport } from "@/lib/content-health.types";

export const Route = createFileRoute("/_authenticated/admin/content-health")({
  component: ContentHealthChecker,
});

function ContentHealthChecker() {
  const school = useSchool();
  const scan = useServerFn(scanContentHealthFn);
  const repair = useServerFn(repairContentHealthFn);
  const [report, setReport] = useState<ContentHealthReport | null>(null);
  const [running, setRunning] = useState<"scan" | "repair" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runScan() {
    setRunning("scan");
    setError(null);
    setMessage(null);
    try {
      const next = await scan({ data: { schoolId: school.id, schoolSlug: school.slug } });
      setReport(next);
      setMessage(next.ok ? "All visible content assets are healthy." : `${next.issues.length} content issue${next.issues.length === 1 ? "" : "s"} found.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Content scan failed.");
    } finally {
      setRunning(null);
    }
  }

  async function runRepair() {
    setRunning("repair");
    setError(null);
    setMessage(null);
    try {
      const result = await repair({ data: { schoolId: school.id, schoolSlug: school.slug } });
      setReport(result.after);
      localStorage.setItem("bb_image_cache_bust", String(result.cacheBuster));
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
      window.dispatchEvent(new CustomEvent("bb:image-cache-refresh", { detail: result.cacheBuster }));
      setMessage(`Repair complete. ${result.actions.join(" ")}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Content repair failed.");
    } finally {
      setRunning(null);
    }
  }

  const issueCount = report?.issues.length ?? 0;
  const healthy = report?.checked ? Math.max(0, report.checked - issueCount) : 0;
  const score = report?.checked ? Math.round((healthy / report.checked) * 100) : 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-secondary">Content</p>
          <h1 className="mt-2 font-serif text-4xl text-primary">Content Health Checker</h1>
          <span className="my-4 block gold-rule" />
          <p className="max-w-2xl text-sm text-muted-foreground">
            Scan and repair logos, favicons, hero banners, gallery photos, news covers, event photos, staff images, downloads, videos, and external links for the current school.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={runScan} disabled={Boolean(running)}>
            {running === "scan" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            Scan
          </Button>
          <Button onClick={runRepair} disabled={Boolean(running)}>
            {running === "repair" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wrench className="mr-2 h-4 w-4" />}
            Repair Missing Content
          </Button>
        </div>
      </header>

      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Could not complete check</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {message && (
        <Alert>
          <CheckCircle2 className="h-4 w-4" />
          <AlertTitle>Status</AlertTitle>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-sm border border-border bg-card p-5">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Health score</p>
          <p className="mt-2 font-serif text-4xl text-primary">{score}%</p>
          <Progress value={score} className="mt-4" />
        </div>
        <div className="rounded-sm border border-border bg-card p-5">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Assets checked</p>
          <p className="mt-2 font-serif text-4xl text-primary">{report?.checked ?? "—"}</p>
        </div>
        <div className="rounded-sm border border-border bg-card p-5">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Issues found</p>
          <p className="mt-2 font-serif text-4xl text-primary">{report?.issues.length ?? "—"}</p>
        </div>
      </section>

      <section className="rounded-sm border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-serif text-2xl text-primary">Report</h2>
          {report && <Badge variant={report.ok ? "default" : "destructive"}>{report.ok ? "Healthy" : "Needs repair"}</Badge>}
        </div>
        <span className="my-4 block gold-rule" />
        {!report ? (
          <p className="text-sm text-muted-foreground">Run a scan to inspect every stored content URL for the current school.</p>
        ) : report.issues.length === 0 ? (
          <div className="flex items-center gap-2 text-sm text-primary"><CheckCircle2 className="h-4 w-4" /> No missing or broken content found.</div>
        ) : (
          <div className="space-y-2">
            {report.issues.slice(0, 120).map((issue) => (
              <div key={`${issue.table}-${issue.id}-${issue.field}`} className="grid gap-2 rounded-sm border border-border p-3 text-sm md:grid-cols-[1fr_auto]">
                <div className="min-w-0">
                  <p className="flex min-w-0 items-center gap-2 font-medium text-primary">
                    <ImageOff className="h-4 w-4 shrink-0 text-destructive" />
                    <span className="truncate">{issue.label}</span>
                  </p>
                  <p className="mt-1 break-all text-xs text-muted-foreground">{issue.table}.{issue.field} · {issue.kind} · {issue.url || "missing"}</p>
                </div>
                <Badge variant="outline" className="h-fit uppercase">{issue.kind}</Badge>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}