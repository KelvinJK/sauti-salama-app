import { describe, expect, it } from "vitest";
import { articles, isPublishable } from "@/lib/content";
import {
  chunkReviewKey,
  defaultNextReviewDate,
  effectiveReview,
  signOffSchema,
  toReviewMap,
  type PublishedReview,
} from "@/lib/content-reviews";
import { contextDocuments } from "@/lib/knowledge-base";
import { buildReviewQueue, filterQueue } from "@/lib/review-queue";

const approved = (over: Partial<PublishedReview> = {}): PublishedReview => ({
  content_type: "article",
  content_id: articles[0]!.slug,
  review_status: "approved",
  reviewer_name: "Dr Asha Mrema",
  reviewer_license: "MCT reg. 12345",
  source_citation: "WHO 2016 ANC recommendations",
  reviewed_at: "2026-12-22",
  next_review_date: "2027-12-22",
  ...over,
});

describe("recorded sign-offs", () => {
  it("an approval recorded in the database makes the article publishable without a code change", () => {
    const a = articles[0]!;
    expect(isPublishable(a.review)).toBe(false);
    const map = toReviewMap([approved()]);
    const live = effectiveReview(a.review, { type: "article", id: a.slug }, map);
    expect(isPublishable(live, new Date("2027-01-01"))).toBe(true);
    expect(live.reviewer_license).toBe("MCT reg. 12345");
  });

  it("a later draft decision takes an item back to pilot content", () => {
    const map = toReviewMap([approved({ review_status: "draft" })]);
    const live = effectiveReview(
      {
        review_status: "approved",
        reviewer_name: "x",
        reviewer_license: "y",
        reviewed_at: "2026-01-01",
        source_citation: "z",
      },
      { type: "article", id: articles[0]!.slug },
      map,
    );
    expect(live.review_status).toBe("draft");
    expect(isPublishable(live)).toBe(false);
  });

  it("an expired approval is not publishable", () => {
    const map = toReviewMap([approved({ next_review_date: "2026-12-31" })]);
    const live = effectiveReview(
      articles[0]!.review,
      { type: "article", id: articles[0]!.slug },
      map,
    );
    expect(isPublishable(live, new Date("2027-01-02"))).toBe(false);
  });

  it("ignores rows with unknown types or statuses, and items without a row keep the code's state", () => {
    const map = toReviewMap([
      approved({ content_type: "video" }),
      approved({ review_status: "published" }),
    ]);
    expect(map.size).toBe(0);
    expect(
      effectiveReview(articles[1]!.review, { type: "article", id: articles[1]!.slug }, map),
    ).toBe(articles[1]!.review);
    expect(effectiveReview(articles[1]!.review, undefined, map)).toBe(articles[1]!.review);
  });

  it("knowledge sections are covered by their article, the nutrition guide or their document", () => {
    expect(chunkReviewKey({ doc_id: "SS-ART-02", section_id: "breastfeeding-basics" })).toEqual({
      type: "article",
      id: "breastfeeding-basics",
    });
    expect(chunkReviewKey({ doc_id: "SS-NUT-01", section_id: "6-8m" })).toEqual({
      type: "nutrition",
      id: "dataset",
    });
    expect(chunkReviewKey({ doc_id: "SS-CTX-03", section_id: "x" })).toEqual({
      type: "knowledge",
      id: "SS-CTX-03",
    });
  });

  it("defaults the next review to twelve months later", () => {
    expect(defaultNextReviewDate(new Date("2026-12-22T10:00:00Z"))).toBe("2027-12-22");
  });

  it("the sign-off form needs a name, licence and source, and a future next review date", () => {
    const base = {
      content_type: "article",
      content_id: "x",
      review_status: "approved",
      reviewer_name: "Dr A",
      reviewer_license: "MCT 1",
      source_citation: "WHO",
    };
    expect(signOffSchema.safeParse(base).success).toBe(true);
    expect(signOffSchema.safeParse({ ...base, reviewer_license: " " }).success).toBe(false);
    expect(signOffSchema.safeParse({ ...base, review_status: "published" }).success).toBe(false);
    expect(signOffSchema.safeParse({ ...base, next_review_date: "2020-01-01" }).success).toBe(
      false,
    );
    expect(signOffSchema.safeParse({ ...base, content_type: "video" }).success).toBe(false);
  });
});

describe("review queue", () => {
  const facility = (id: string, verified: boolean) => ({
    id,
    name: id,
    district: "Ilala",
    region: "Dar es Salaam",
    address: null,
    phone: null,
    services: ["antenatal"],
    verified,
  });
  const queue = buildReviewQueue([facility("f1", false), facility("f2", true)]);

  it("lists every article, every knowledge document, the nutrition dataset and only unverified facilities", () => {
    const keys = queue.map((i) => `${i.key.type}:${i.key.id}`);
    for (const a of articles) expect(keys).toContain(`article:${a.slug}`);
    for (const d of contextDocuments) expect(keys).toContain(`knowledge:${d.doc_id}`);
    expect(keys).toContain("knowledge:SS-PREG-01");
    expect(keys).toContain("nutrition:dataset");
    expect(keys).toContain("facility:f1");
    expect(keys).not.toContain("facility:f2");
  });

  it("every item has text in both languages for side-by-side reading", () => {
    for (const item of queue) {
      expect(item.sections.length).toBeGreaterThan(0);
      for (const s of item.sections) {
        expect(s.body.en.trim()).not.toBe("");
        expect(s.body.sw.trim()).not.toBe("");
      }
    }
  });

  it("filters by review state using the recorded decisions", () => {
    const map = toReviewMap([approved()]);
    const approvedItems = filterQueue(queue, "approved", map);
    expect(approvedItems.map((i) => i.key.id)).toEqual([articles[0]!.slug]);
    expect(filterQueue(queue, "needs_review", map)).toHaveLength(queue.length - 1);
    expect(filterQueue(queue, "all", map)).toHaveLength(queue.length);
  });
});
