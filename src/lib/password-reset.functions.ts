import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const eventSchema = z.object({
  action: z.enum([
    "password_reset_requested",
    "password_reset_email_sent",
    "password_reset_successful",
    "password_reset_failed",
    "password_changed_by_admin",
  ]),
  school_id: z.string().uuid().optional().nullable(),
  email: z.string().optional().nullable(),
  target_user_id: z.string().uuid().optional().nullable(),
  metadata: z.record(z.string(), z.any()).optional(),
});

/**
 * Public log endpoint (no auth) used by the forgot/reset flow.
 * We deliberately store the email in metadata rather than resolving user_id
 * to avoid leaking whether the account exists.
 */
export const logPasswordEvent = createServerFn({ method: "POST" })
  .inputValidator((raw: unknown) => eventSchema.parse(raw))
  .handler(async ({ data }) => {
    let ip: string | null = null;
    let ua: string | null = null;
    try {
      const { getRequest } = await import("@tanstack/react-start/server");
      const req = getRequest();
      const h = req.headers;
      ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("cf-connecting-ip") ?? null;
      ua = h.get("user-agent") ?? null;
    } catch {}
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("audit_logs").insert({
      school_id: data.school_id ?? null,
      action: data.action,
      entity: "auth",
      metadata: { email: data.email ?? null, ip, ua, ...(data.metadata ?? {}) },
    });
    return { ok: true };
  });

const adminSchema = z.object({
  school_id: z.string().uuid(),
  target_email: z.string().email(),
  redirect_to: z.string().url(),
});

/**
 * Admin action: send a password reset email to a user of the current school.
 * The caller must have school_admin/super_admin role for the school.
 */
export const adminSendPasswordReset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => adminSchema.parse(raw))
  .handler(async ({ data, context }) => {
    const { data: canManage, error: roleErr } = await context.supabase.rpc("can_manage_school", {
      _user_id: context.userId,
      _school_id: data.school_id,
    });
    if (roleErr || !canManage) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Verify target user belongs to this school before triggering the reset,
    // so a school admin cannot reset users from another tenant.
    const { data: rows, error: rolesErr } = await supabaseAdmin
      .from("user_roles")
      .select("user_id, school_id")
      .eq("school_id", data.school_id);
    if (rolesErr) throw rolesErr;
    const memberIds = new Set((rows ?? []).map((r: any) => r.user_id));

    // Look up target auth user by email.
    const { data: list, error: listErr } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });
    if (listErr) throw listErr;
    const target = list.users.find((u) => u.email?.toLowerCase() === data.target_email.toLowerCase());
    if (!target || !memberIds.has(target.id)) {
      // Do not reveal — return success-looking response but log a failure.
      await supabaseAdmin.from("audit_logs").insert({
        user_id: context.userId,
        school_id: data.school_id,
        action: "password_reset_failed",
        entity: "auth",
        metadata: { reason: "target_not_in_school", target_email: data.target_email },
      });
      return { ok: true };
    }

    const { error: resetErr } = await supabaseAdmin.auth.resetPasswordForEmail(data.target_email, {
      redirectTo: data.redirect_to,
    });
    if (resetErr) throw resetErr;

    await supabaseAdmin.from("audit_logs").insert({
      user_id: context.userId,
      school_id: data.school_id,
      action: "password_reset_email_sent",
      entity: "auth",
      entity_id: target.id,
      metadata: { target_email: data.target_email, sent_by_admin: true },
    });
    return { ok: true };
  });
