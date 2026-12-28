import { isPublishable, type ContentReview } from "@/lib/content";
import type { ContentKey } from "@/lib/content-reviews";
import { useEffectiveReview } from "@/lib/live-reviews";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * The one place an article's review state is put into words. Drafts always say they are pilot
 * content, so nothing in the app claims a clinical review that has not happened.
 */
export function ReviewNotice({
  review: codeReview,
  contentKey,
  variant = "inline",
  className,
}: {
  review: ContentReview;
  /** The item's key in the sign-off audit trail. A recorded decision replaces `review`. */
  contentKey?: ContentKey;
  variant?: "inline" | "banner";
  className?: string;
}) {
  const { lang, t } = useI18n();
  const review = useEffectiveReview(codeReview, contentKey);
  if (isPublishable(review)) {
    const line =
      lang === "sw"
        ? `Imekaguliwa kitabibu na ${review.reviewer_name} (${review.reviewer_license}), ${review.reviewed_at}. Chanzo: ${review.source_citation}`
        : `Clinically reviewed by ${review.reviewer_name} (${review.reviewer_license}), ${review.reviewed_at}. Source: ${review.source_citation}`;
    return (
      <p
        className={cn(
          variant === "banner"
            ? "rounded-2xl bg-mint p-4 text-sm font-semibold"
            : "text-xs font-semibold text-muted-foreground",
          className,
        )}
      >
        {line}
      </p>
    );
  }
  return (
    <p
      className={cn(
        variant === "banner"
          ? "rounded-2xl bg-peach p-4 text-sm font-semibold"
          : "text-xs font-semibold text-secondary-ink",
        className,
      )}
    >
      {t("review_pending")}
    </p>
  );
}
