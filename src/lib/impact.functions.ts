import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { impactEventSchema, type ImpactRow } from "./impact";
import { impactRepo, rolesRepo } from "./repositories";

/**
 * Counts one anonymous event. Takes no identity: no session, no user id, and nothing from the request
 * (IP address, user agent) is read or stored. Failures are swallowed: counting must never get in the
 * way of someone looking for help.
 */
export const recordImpact = createServerFn({ method: "POST" })
  .inputValidator((input) => impactEventSchema.parse(input))
  .handler(async ({ data }) => {
    if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]) return { ok: false };
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await impactRepo.record(supabaseAdmin, data);
      return { ok: true };
    } catch {
      return { ok: false };
    }
  });

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Grouped counts for a period. Admins only: row-level security returns nothing to anyone else. */
export const impactSummary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({ from: day, to: day })
      .refine((v) => v.from <= v.to, "The start date must be before the end date.")
      .parse(input),
  )
  .handler(async ({ data, context }): Promise<ImpactRow[]> => {
    const held = await rolesRepo
      .rolesOf(context.supabase, context.userId)
      .catch(() => new Set<string>());
    if (!held.has("admin")) throw new Error("Only admins can see impact reports.");
    try {
      const rows = await impactRepo.summary(context.supabase, data.from, data.to);
      return rows.map((r) => ({ ...r, events: Number(r.events) }));
    } catch {
      throw new Error("Could not load the impact report.");
    }
  });
