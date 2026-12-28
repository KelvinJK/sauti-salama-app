import { articles, type ContentReview } from "./content";
import {
  NUTRITION_DATASET_ID,
  effectiveReview,
  type ContentKey,
  type ReviewMap,
} from "./content-reviews";
import { isPublishable } from "./content";
import { contextDocuments, knowledgeChunks } from "./knowledge-base";
import { nutritionReview, recipes } from "./nutrition-data";

type Bilingual = { en: string; sw: string };

export type QueueSection = { title: Bilingual | null; body: Bilingual };

/** One item a clinician can sign off, with its text in both languages for side-by-side reading. */
export type QueueItem = {
  key: ContentKey;
  title: Bilingual;
  /** Short label for the kind of item, in both languages. */
  kind: Bilingual;
  sections: QueueSection[];
  source_citation: string;
  /** The review state written in the code; a recorded decision replaces it. */
  codeReview: ContentReview;
};

export type QueueFacility = {
  id: string;
  name: string;
  district: string;
  region: string;
  address: string | null;
  phone: string | null;
  services: string[];
  hours?: string | null;
  verified: boolean;
};

const same = (s: string): Bilingual => ({ en: s, sw: s });
const APP_CITATION = "Sauti Salama editorial content, based on WHO and Tanzania MoH guidance";

function articleItems(): QueueItem[] {
  return articles.map((a) => ({
    key: { type: "article", id: a.slug },
    title: a.title,
    kind: { en: "Article", sw: "Makala" },
    sections: [
      { title: { en: "Summary", sw: "Muhtasari" }, body: a.summary },
      { title: null, body: { en: a.body.en.join("\n\n"), sw: a.body.sw.join("\n\n") } },
    ],
    source_citation: a.review.source_citation ?? APP_CITATION,
    codeReview: a.review,
  }));
}

function knowledgeItems(): QueueItem[] {
  const docs = [
    ...contextDocuments,
    {
      doc_id: "SS-PREG-01",
      title: { en: "Pregnancy week by week", sw: "Ujauzito wiki kwa wiki" },
      source_citation: APP_CITATION,
      review: { review_status: "draft" } as ContentReview,
    },
  ];
  return docs.map((d) => ({
    key: { type: "knowledge", id: d.doc_id },
    title: d.title,
    kind: { en: `Knowledge base · ${d.doc_id}`, sw: `Hazina ya maarifa · ${d.doc_id}` },
    sections: knowledgeChunks
      .filter((c) => c.doc_id === d.doc_id)
      .map((c) => ({ title: c.title, body: c.body })),
    source_citation: d.source_citation,
    codeReview: d.review,
  }));
}

function nutritionItem(): QueueItem {
  const guide = knowledgeChunks
    .filter((c) => c.doc_id.startsWith("SS-NUT-"))
    .map((c) => ({ title: c.title, body: c.body }));
  const recipeSections = recipes.map((r) => ({
    title: { en: `Recipe: ${r.name.en}`, sw: `Mapishi: ${r.name.sw}` },
    body: { en: r.steps.en.join("\n"), sw: r.steps.sw.join("\n") },
  }));
  return {
    key: { type: "nutrition", id: NUTRITION_DATASET_ID },
    title: {
      en: "Child meal planner: guidance and recipes",
      sw: "Mpangaji wa chakula cha mtoto: miongozo na mapishi",
    },
    kind: { en: "Nutrition dataset", sw: "Data ya lishe" },
    sections: [...guide, ...recipeSections],
    source_citation: nutritionReview.source_citation ?? APP_CITATION,
    codeReview: nutritionReview,
  };
}

function facilityItem(f: QueueFacility): QueueItem {
  const lines = [
    `${f.district}, ${f.region}`,
    f.address ? `Address: ${f.address}` : "",
    f.phone ? `Phone: ${f.phone}` : "",
    f.hours ? `Hours: ${f.hours}` : "",
    `Services: ${f.services.join(", ")}`,
  ].filter(Boolean);
  return {
    key: { type: "facility", id: f.id },
    title: same(f.name),
    kind: { en: "Facility (unverified)", sw: "Kituo (hakijathibitishwa)" },
    sections: [{ title: null, body: same(lines.join("\n")) }],
    source_citation: "",
    codeReview: { review_status: "draft" },
  };
}

/** Everything that can be signed off. Facilities appear only while unverified. */
export function buildReviewQueue(facilities: readonly QueueFacility[] = []): QueueItem[] {
  return [
    ...articleItems(),
    ...knowledgeItems(),
    nutritionItem(),
    ...facilities.filter((f) => !f.verified).map(facilityItem),
  ];
}

export type QueueFilter = "needs_review" | "approved" | "all";

export function filterQueue(
  items: readonly QueueItem[],
  filter: QueueFilter,
  reviews: ReviewMap | undefined,
): QueueItem[] {
  if (filter === "all") return [...items];
  return items.filter(
    (i) => isPublishable(effectiveReview(i.codeReview, i.key, reviews)) === (filter === "approved"),
  );
}
