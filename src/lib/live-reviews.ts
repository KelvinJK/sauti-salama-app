import { useQuery } from "@tanstack/react-query";
import type { ContentReview } from "./content";
import { effectiveReview, toReviewMap, type ContentKey, type ReviewMap } from "./content-reviews";
import { reviewsRepo } from "./repositories";

export const PUBLISHED_REVIEWS_KEY = ["published-reviews"] as const;

/**
 * The current sign-off of every item, read once and shared. When it cannot be read (offline, no
 * database configured) the app falls back to the review state written in the code, which is draft.
 */
export function usePublishedReviews(): ReviewMap | undefined {
  const { data } = useQuery({
    queryKey: PUBLISHED_REVIEWS_KEY,
    queryFn: async () => toReviewMap(await reviewsRepo.listPublished()),
    staleTime: 5 * 60_000,
    retry: false,
  });
  return data;
}

/** The review to show for one item: its latest recorded decision, or the code's own state. */
export function useEffectiveReview(
  base: ContentReview,
  key: ContentKey | undefined,
): ContentReview {
  return effectiveReview(base, key, usePublishedReviews());
}
