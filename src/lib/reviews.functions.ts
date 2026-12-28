import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { contentTypes, signOffSchema } from "./content-reviews";
import { facilitiesRepo, reviewsRepo } from "./repositories";

/** Records a reviewer's decision. Row-level security accepts it only from an admin or clinician, as themselves. */
export const recordReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => signOffSchema.parse(input))
  .handler(async ({ data, context }) => {
    try {
      const saved = await reviewsRepo.record(context.supabase, context.userId, data);
      // An approved facility is also marked verified, with the reviewer as provenance. Facility
      // edits are admin-only, so for a clinician this step is refused and an admin confirms it.
      let facilityVerified = false;
      if (data.content_type === "facility" && data.review_status === "approved") {
        try {
          await facilitiesRepo.update(
            data.content_id,
            {
              verified: true,
              verified_at: new Date().toISOString(),
              verified_by: `${data.reviewer_name} (${data.reviewer_license})`,
              verification_source: data.source_citation,
            },
            context.supabase,
          );
          facilityVerified = true;
        } catch {
          facilityVerified = false;
        }
      }
      return { id: saved.id, created_at: saved.created_at, facilityVerified };
    } catch {
      throw new Error(
        "The decision was not saved. Only admins and clinicians can sign off content.",
      );
    }
  });

/** Every decision recorded for one item, newest first, notes included. Reviewers only. */
export const reviewHistory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({ content_type: z.enum(contentTypes), content_id: z.string().min(1).max(200) })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    try {
      const rows = await reviewsRepo.history(context.supabase, data.content_type, data.content_id);
      return rows.map((r) => ({
        id: r.id,
        review_status: r.review_status,
        reviewer_name: r.reviewer_name,
        reviewer_license: r.reviewer_license,
        source_citation: r.source_citation,
        review_notes: r.review_notes,
        reviewed_at: r.reviewed_at,
        next_review_date: r.next_review_date,
        created_at: r.created_at,
      }));
    } catch {
      throw new Error("Could not load the review history.");
    }
  });
