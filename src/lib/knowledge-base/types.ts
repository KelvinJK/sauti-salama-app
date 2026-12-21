import type { ContentReview } from "../content";

export type KnowledgeTopic =
  | "clinical_safety"
  | "reproductive"
  | "maternal"
  | "child_nutrition"
  | "mental_health"
  | "gbv_safety"
  | "care_navigation";

export const knowledgeTopics: KnowledgeTopic[] = [
  "clinical_safety",
  "reproductive",
  "maternal",
  "child_nutrition",
  "mental_health",
  "gbv_safety",
  "care_navigation",
];

export type Bilingual = { en: string; sw: string };

/** One retrievable passage, in both languages, with its source and review state. */
export type KnowledgeChunk = {
  /** `${doc_id}#${section_id}`, unique across the index. */
  id: string;
  /** e.g. SS-CTX-01 for curated context documents; SS-ART, SS-NUT, SS-PREG for in-app content. */
  doc_id: string;
  section_id: string;
  topic: KnowledgeTopic;
  title: Bilingual;
  body: Bilingual;
  keywords: string[];
  source_citation: string;
  review: ContentReview;
};

export type KnowledgeDocument = {
  doc_id: string;
  topic: KnowledgeTopic;
  title: Bilingual;
  source_citation: string;
  review: ContentReview;
};
