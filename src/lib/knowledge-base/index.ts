import { articles } from "../content";
import { pregnancyWeeks } from "../pregnancy-content";
import {
  bandRules,
  nutritionReview,
  prepNoFridge,
  prepRules,
  prepWithFridge,
  type AgeBand,
} from "../nutrition-data";
import { contextChunks } from "./generated-context";
import type { KnowledgeChunk, KnowledgeTopic } from "./types";

export type { KnowledgeChunk, KnowledgeDocument, KnowledgeTopic, Bilingual } from "./types";
export { contextChunks, contextDocuments } from "./generated-context";

const ARTICLE_TOPIC: Record<(typeof articles)[number]["topic"], KnowledgeTopic> = {
  reproductive: "reproductive",
  menstrual: "reproductive",
  maternal: "maternal",
  child: "child_nutrition",
  nutrition: "child_nutrition",
};
const APP_CITATION = "Sauti Salama editorial content, based on WHO and Tanzania MoH guidance";

// In-app articles, as SS-ART-01.. in their listed order.
const articleChunks: KnowledgeChunk[] = articles.map((a, i) => {
  const docId = `SS-ART-${String(i + 1).padStart(2, "0")}`;
  return {
    id: `${docId}#${a.slug}`,
    doc_id: docId,
    section_id: a.slug,
    topic: ARTICLE_TOPIC[a.topic],
    title: a.title,
    body: {
      en: [a.summary.en, ...a.body.en].join(" "),
      sw: [a.summary.sw, ...a.body.sw].join(" "),
    },
    keywords: a.slug.split("-"),
    source_citation: a.review.source_citation ?? APP_CITATION,
    review: a.review,
  };
});

// Child meal planner guidance (Sprint 2), as SS-NUT-01.
const nutritionCitation = nutritionReview.source_citation ?? APP_CITATION;
const bandKeywords: Record<AgeBand, string[]> = {
  "0-6m": [
    "newborn",
    "exclusive",
    "breastfeeding",
    "breast",
    "milk",
    "water",
    "miezi",
    "maziwa",
    "kunyonyesha",
    "pekee",
  ],
  "6-8m": [
    "6",
    "7",
    "8",
    "months",
    "first",
    "foods",
    "porridge",
    "mashed",
    "uji",
    "miezi",
    "vyakula",
    "kwanza",
  ],
  "9-11m": ["9", "10", "11", "months", "finger", "foods", "snacks", "miezi", "vitafunio"],
  "12-23m": ["12", "18", "months", "toddler", "family", "foods", "mwaka", "miezi", "familia"],
  "2-5y": ["2", "3", "4", "5", "years", "child", "meals", "miaka", "mtoto", "milo"],
};
const nutritionChunks: KnowledgeChunk[] = [
  ...(Object.keys(bandRules) as AgeBand[]).map((band) => {
    const r = bandRules[band];
    return {
      id: `SS-NUT-01#band-${band}`,
      doc_id: "SS-NUT-01",
      section_id: `band-${band}`,
      topic: "child_nutrition" as const,
      title: { en: `Feeding a child aged ${r.label.en}`, sw: `Kumlisha mtoto wa ${r.label.sw}` },
      body: {
        en: `${r.frequency.en} ${r.portion.en} ${r.texture.en}`,
        sw: `${r.frequency.sw} ${r.portion.sw} ${r.texture.sw}`,
      },
      keywords: [
        "feeding",
        "meals",
        "portion",
        "texture",
        "how much",
        "how often",
        "kulisha",
        "milo",
        "kiasi",
        ...bandKeywords[band],
      ],
      source_citation: nutritionCitation,
      review: nutritionReview,
    };
  }),
  {
    id: "SS-NUT-01#prep-no-fridge",
    doc_id: "SS-NUT-01",
    section_id: "prep-no-fridge",
    topic: "child_nutrition",
    title: {
      en: "Preparing child food ahead without a fridge",
      sw: "Kuandaa chakula cha mtoto mapema bila friji",
    },
    body: {
      en: [
        ...prepNoFridge.map((s) => `${s.title.en}: ${s.keeps.en}`),
        ...prepRules.always.map((r) => r.en),
      ].join(" "),
      sw: [
        ...prepNoFridge.map((s) => `${s.title.sw}: ${s.keeps.sw}`),
        ...prepRules.always.map((r) => r.sw),
      ].join(" "),
    },
    keywords: [
      "prep",
      "prepare",
      "ahead",
      "store",
      "storage",
      "flour",
      "no fridge",
      "kuandaa",
      "mapema",
      "kuhifadhi",
      "unga",
      "bila friji",
    ],
    source_citation: nutritionCitation,
    review: nutritionReview,
  },
  {
    id: "SS-NUT-01#prep-fridge",
    doc_id: "SS-NUT-01",
    section_id: "prep-fridge",
    topic: "child_nutrition",
    title: {
      en: "Preparing child food ahead with a fridge",
      sw: "Kuandaa chakula cha mtoto mapema ukiwa na friji",
    },
    body: {
      en: [
        ...prepWithFridge.map((s) => `${s.title.en}: ${s.keeps.en}`),
        ...prepRules.fridge.map((r) => r.en),
      ].join(" "),
      sw: [
        ...prepWithFridge.map((s) => `${s.title.sw}: ${s.keeps.sw}`),
        ...prepRules.fridge.map((r) => r.sw),
      ].join(" "),
    },
    keywords: ["fridge", "freezer", "reheat", "leftovers", "friji", "kupasha", "moto"],
    source_citation: nutritionCitation,
    review: nutritionReview,
  },
];

// Pregnancy week guide, as SS-PREG-01.
const pregnancyChunks: KnowledgeChunk[] = pregnancyWeeks.map((w) => ({
  id: `SS-PREG-01#week-${w.week}`,
  doc_id: "SS-PREG-01",
  section_id: `week-${w.week}`,
  topic: "maternal",
  title: w.title,
  body: {
    en: `${w.summary.en} ${w.tips.en.join(" ")}`,
    sw: `${w.summary.sw} ${w.tips.sw.join(" ")}`,
  },
  keywords: ["week", "wiki", String(w.week), "pregnancy", "ujauzito", "mimba"],
  source_citation: APP_CITATION,
  review: { review_status: "draft" },
}));

/** Everything the on-device assistant can answer from. */
export const knowledgeChunks: KnowledgeChunk[] = [
  ...contextChunks,
  ...articleChunks,
  ...nutritionChunks,
  ...pregnancyChunks,
];
