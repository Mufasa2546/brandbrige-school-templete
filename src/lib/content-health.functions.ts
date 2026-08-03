import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { repairContentHealth, scanContentHealth } from "./content-health.server";

export const scanContentHealthFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ schoolId: z.string().uuid(), schoolSlug: z.string().min(1) }).parse(data))
  .handler(async ({ data, context }) => scanContentHealth(context.supabase, context.userId, data));

export const repairContentHealthFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ schoolId: z.string().uuid(), schoolSlug: z.string().min(1) }).parse(data))
  .handler(async ({ data, context }) => repairContentHealth(context.supabase, context.userId, data));