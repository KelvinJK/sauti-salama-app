import { describe, expect, it } from "vitest";
import { articles, isPublishable, type ContentReview } from "@/lib/content";

const approved: ContentReview = {
  review_status: "approved",
  reviewer_name: "Dr A. Example",
  reviewer_license: "Medical Council of Tanganyika reg. 0000",
  reviewed_at: "2026-12-01",
  next_review_date: "2027-12-01",
  source_citation: "WHO recommendations on antenatal care (2016)",
};
const today = new Date("2026-12-21T12:00:00");

describe("isPublishable", () => {
  it("accepts approved content with complete, current review details", () => {
    expect(isPublishable(approved, today)).toBe(true);
  });

  it.each(["draft", "in_review"] as const)("rejects %s content", (review_status) => {
    expect(isPublishable({ ...approved, review_status }, today)).toBe(false);
  });

  it.each(["reviewer_name", "reviewer_license", "reviewed_at", "source_citation"] as const)(
    "rejects approval without %s",
    (field) => {
      expect(isPublishable({ ...approved, [field]: "" }, today)).toBe(false);
      expect(isPublishable({ ...approved, [field]: undefined }, today)).toBe(false);
    },
  );

  it("rejects a review that is past its next review date", () => {
    expect(isPublishable({ ...approved, next_review_date: "2026-12-20" }, today)).toBe(false);
    expect(isPublishable({ ...approved, next_review_date: "2026-12-21" }, today)).toBe(true);
  });
});

describe("articles", () => {
  it("ships every article as a draft until a clinician approves it", () => {
    expect(articles.length).toBeGreaterThan(0);
    for (const a of articles) expect(isPublishable(a.review, today)).toBe(false);
  });
});
