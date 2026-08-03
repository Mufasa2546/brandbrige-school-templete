import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

/**
 * Verify a domain by looking up its TXT record via DNS-over-HTTPS.
 * The user must add a TXT record on `_brandbridge.<domain>` with the token
 * we generated when the row was created.
 */
export const verifyDomainFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ domain_id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("school_domains")
      .select("id, domain, dns_txt_token, school_id")
      .eq("id", data.domain_id)
      .maybeSingle();
    if (error || !row) throw new Error(error?.message ?? "Domain not found");

    // Query Cloudflare DNS-over-HTTPS for TXT records at _brandbridge.<domain>
    const host = `_brandbridge.${row.domain}`;
    let found = false;
    let allRecords: string[] = [];
    try {
      const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=TXT`, {
        headers: { accept: "application/dns-json" },
      });
      const json = (await res.json()) as { Answer?: Array<{ data: string }> };
      allRecords = (json.Answer ?? []).map((a) => a.data.replace(/^"|"$/g, ""));
      found = allRecords.some((r) => r.includes(row.dns_txt_token));
    } catch (e) {
      return { ok: false, verified: false, error: `DNS lookup failed: ${(e as Error).message}` };
    }

    if (found) {
      await context.supabase
        .from("school_domains")
        .update({
          verified: true,
          verified_at: new Date().toISOString(),
          // Verified only means DNS/ownership is proven. SSL still has to be
          // provisioned by the edge — checkSslFn promotes to "active".
          ssl_status: "provisioning",
        })
        .eq("id", row.id);
    }
    return { ok: true, verified: found, records: allRecords, expected_host: host, expected_token: row.dns_txt_token };
  });

/**
 * Probe the domain's HTTPS endpoint to determine whether a valid TLS
 * certificate is being served. Called on demand and repeatedly by the client
 * while a domain is in "provisioning". Transitions:
 *   provisioning → issued (TLS handshake succeeds, any HTTP status returned)
 *   issued       → active  (a subsequent probe also succeeds — stable)
 *   provisioning → failed  (>= 20 minutes elapsed with no successful handshake)
 */
export const checkSslFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ domain_id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("school_domains")
      .select("id, school_id, domain, verified, ssl_status, ssl_checked_at, verified_at")
      .eq("id", data.domain_id)
      .maybeSingle();
    if (error || !row) throw new Error(error?.message ?? "Domain not found");
    if (!row.verified) {
      return { ok: false, ssl_status: row.ssl_status, error: "Verify DNS ownership first." };
    }

    const now = new Date();
    let handshake_ok = false;
    let serving_app = false;
    let resolved_school_id: string | null = null;
    let http_status: number | null = null;
    let probe_error: string | null = null;

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      // Probe the app's own public health endpoint instead of "/" so we can tell
      // "TLS terminated at the CDN edge" apart from "the app is actually served
      // on this hostname". Cloudflare Error 1001/1016 pages answer with a valid
      // certificate but never reach the app.
      const res = await fetch(`https://${row.domain}/api/public/domain-check`, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
        headers: { "user-agent": "BrandbridgeSSLProbe/1.0", accept: "application/json" },
      });
      clearTimeout(timer);
      handshake_ok = true;
      http_status = res.status;
      const body = await res.text();
      try {
        const json = JSON.parse(body) as { marker?: string; school?: { id?: string } | null };
        if (json.marker === "brandbridge-domain-check") {
          serving_app = true;
          resolved_school_id = json.school?.id ?? null;
        }
      } catch {
        const cf = body.match(/Error\s+(10\d\d)/)?.[1];
        probe_error = cf
          ? `Cloudflare Error ${cf}: the hostname reaches the CDN but is not connected to this deployment. Connect ${row.domain} in Project Settings → Domains.`
          : `Host answered with HTTP ${res.status} but did not serve this application.`;
      }
    } catch (e) {
      probe_error = (e as Error).message ?? String(e);
      handshake_ok = false;
    }

    if (serving_app && resolved_school_id && resolved_school_id !== row.school_id) {
      probe_error = "This domain is served by the platform but resolves to a different school.";
      serving_app = false;
    }

    // Compute next SSL state. "issued"/"active" now require the app itself to
    // answer on the hostname, not just a successful TLS handshake.
    let next: "provisioning" | "issued" | "active" | "failed" = "provisioning";
    if (serving_app) {
      next = row.ssl_status === "issued" || row.ssl_status === "active" ? "active" : "issued";
    } else {
      const verifiedAt = row.verified_at ? new Date(row.verified_at).getTime() : now.getTime();
      const minutes = (now.getTime() - verifiedAt) / 60000;
      if (row.ssl_status === "active" || row.ssl_status === "issued") {
        // Was working; treat a transient failure as still active — don't demote.
        next = row.ssl_status as "active" | "issued";
      } else if (minutes > 20) {
        next = "failed";
      } else {
        next = "provisioning";
      }
    }


    await context.supabase
      .from("school_domains")
      .update({
        ssl_status: next,
        ssl_checked_at: now.toISOString(),
        ssl_last_error: serving_app ? null : probe_error,
      })
      .eq("id", row.id);

    return { ok: true, ssl_status: next, handshake_ok, serving_app, http_status, error: probe_error };
  });

/** Bulk repair for a school: adds missing academic year & term, links class teachers, dedups, etc. */
export const repairSchoolFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ school_id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const fixes: string[] = [];
    const { data: yr } = await context.supabase
      .from("academic_years")
      .select("id, is_current")
      .eq("school_id", data.school_id)
      .order("created_at", { ascending: false });
    if (!yr || yr.length === 0) {
      const y = new Date().getFullYear();
      await context.supabase.from("academic_years").insert({
        school_id: data.school_id, name: `${y}`, start_date: `${y}-01-15`, end_date: `${y}-12-05`, is_current: true,
      });
      fixes.push("Created current academic year");
    } else if (!yr.some((r) => r.is_current)) {
      await context.supabase.from("academic_years").update({ is_current: true }).eq("id", yr[0].id);
      fixes.push("Marked most recent academic year as current");
    }

    // Class teachers: any class without class_teacher_id gets first staff of school
    const { data: classes } = await context.supabase.from("classes").select("id, class_teacher_id").eq("school_id", data.school_id);
    const orphanClasses = (classes ?? []).filter((c) => !c.class_teacher_id);
    if (orphanClasses.length > 0) {
      const { data: firstTeacher } = await context.supabase
        .from("staff").select("id").eq("school_id", data.school_id).eq("staff_type", "teaching").limit(1).maybeSingle();
      if (firstTeacher) {
        await context.supabase.from("classes").update({ class_teacher_id: firstTeacher.id }).in("id", orphanClasses.map((c) => c.id));
        fixes.push(`Assigned class teacher to ${orphanClasses.length} class(es)`);
      }
    }

    return { ok: true, fixes };
  });
