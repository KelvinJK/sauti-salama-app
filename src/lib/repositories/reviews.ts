import type { SignOff } from "../content-reviews";
import { browserDb, type Db } from "./db";

/** Clinician sign-offs (content_reviews). Inserts only: a decision is changed by recording a new one. */
export const reviewsRepo = {
  /** The current decision for every item. Public: no reviewer account ids or private notes. */
  async listPublished(db: Db = browserDb) {
    const { data, error } = await db.rpc("published_content_reviews");
    if (error) throw error;
    return data ?? [];
  },
  /** Full audit trail for one item, newest first. Reviewers only (row-level security). */
  async history(db: Db, type: string, id: string) {
    const { data, error } = await db
      .from("content_reviews")
      .select("*")
      .eq("content_type", type)
      .eq("content_id", id)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
  async record(db: Db, userId: string, decision: SignOff) {
    const { data, error } = await db
      .from("content_reviews")
      .insert({
        content_type: decision.content_type,
        content_id: decision.content_id,
        review_status: decision.review_status,
        reviewer_name: decision.reviewer_name,
        reviewer_license: decision.reviewer_license,
        source_citation: decision.source_citation,
        review_notes: decision.review_notes || null,
        next_review_date: decision.next_review_date ?? null,
        reviewed_by: userId,
      })
      .select("id, created_at")
      .single();
    if (error) throw error;
    return data;
  },
};
