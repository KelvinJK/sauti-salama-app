import { z } from "zod";
import type { ContentReview, ReviewStatus } from "./content";

// Clinician sign-off, recorded in the content_reviews audit table. The newest decision for an item
// replaces the review state written in the code, so an approval shows across the app without a deploy.

export const contentTypes = ["article", "knowledge", "nutrition", "facility"] as const;
export type ContentType = (typeof contentTypes)[number];
export const reviewStatuses = [
  "draft",
  "in_review",
  "approved",
] as const satisfies readonly ReviewStatus[];

/** Identifies one reviewable item: an article slug, a knowledge document id, the nutrition dataset or a facility id. */
export type ContentKey = { type: ContentType; id: string };
export const NUTRITION_DATASET_ID = "dataset";

export function reviewKey(key: ContentKey): string {
  return `${key.type}:${key.id}`;
}

/** Which item's review covers a knowledge-base section: its article, the nutrition guide, or its document. */
export function chunkReviewKey(chunk: { doc_id: string; section_id: string }): ContentKey {
  if (chunk.doc_id.startsWith("SS-ART-")) return { type: "article", id: chunk.section_id };
  if (chunk.doc_id.startsWith("SS-NUT-")) return { type: "nutrition", id: NUTRITION_DATASET_ID };
  return { type: "knowledge", id: chunk.doc_id };
}

/** A row of published_content_reviews(): the current decision, without reviewer account or notes. */
export type PublishedReview = {
  content_type: string;
  content_id: string;
  review_status: string;
  reviewer_name: string;
  reviewer_license: string;
  source_citation: string;
  reviewed_at: string;
  next_review_date: string | null;
};

export type ReviewMap = ReadonlyMap<string, ContentReview>;

export function toReviewMap(rows: readonly PublishedReview[]): ReviewMap {
  const map = new Map<string, ContentReview>();
  for (const r of rows) {
    if (!(contentTypes as readonly string[]).includes(r.content_type)) continue;
    if (!(reviewStatuses as readonly string[]).includes(r.review_status)) continue;
    map.set(`${r.content_type}:${r.content_id}`, {
      review_status: r.review_status as ReviewStatus,
      reviewer_name: r.reviewer_name,
      reviewer_license: r.reviewer_license,
      source_citation: r.source_citation,
      reviewed_at: r.reviewed_at,
      ...(r.next_review_date ? { next_review_date: r.next_review_date } : {}),
    });
  }
  return map;
}

/** The recorded decision when there is one (it may also move an item back to draft), otherwise the code's own state. */
export function effectiveReview(
  base: ContentReview,
  key: ContentKey | undefined,
  map: ReviewMap | undefined,
): ContentReview {
  if (!key || !map) return base;
  return map.get(reviewKey(key)) ?? base;
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Twelve months after the review date, the default next review. */
export function defaultNextReviewDate(today: Date = new Date()): string {
  const d = new Date(Date.UTC(today.getUTCFullYear() + 1, today.getUTCMonth(), today.getUTCDate()));
  // 29 February has no twin next year: Date rolls it to 1 March, which is fine for a review deadline.
  return isoDate(d);
}

const text = (min: number, max: number) => z.string().trim().min(min).max(max);

export const signOffSchema = z
  .object({
    content_type: z.enum(contentTypes),
    content_id: text(1, 200),
    review_status: z.enum(reviewStatuses),
    reviewer_name: text(2, 120),
    reviewer_license: text(2, 120),
    source_citation: text(2, 1000),
    review_notes: z.string().trim().max(4000).optional(),
    next_review_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  })
  .refine((v) => !v.next_review_date || v.next_review_date > isoDate(new Date()), {
    message: "The next review date must be after today.",
    path: ["next_review_date"],
  });
export type SignOff = z.infer<typeof signOffSchema>;
