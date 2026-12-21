// Parses curated context files (docs/context/*.md or *.json) into knowledge chunks.
// Type-only imports: the Node ingest script loads this file directly.
import type { ContentReview, ReviewStatus } from "../content";
import type { KnowledgeChunk, KnowledgeDocument, KnowledgeTopic } from "./types";

const TOPICS: KnowledgeTopic[] = [
  "clinical_safety",
  "reproductive",
  "maternal",
  "child_nutrition",
  "mental_health",
  "gbv_safety",
  "care_navigation",
];
const STATUSES: ReviewStatus[] = ["draft", "in_review", "approved"];

export type ParsedContext = { document: KnowledgeDocument; chunks: KnowledgeChunk[] };

function fail(file: string, message: string): never {
  throw new Error(`${file}: ${message}`);
}

function review(meta: Record<string, string>, file: string): ContentReview {
  const status = (meta["review_status"] ?? "draft") as ReviewStatus;
  if (!STATUSES.includes(status)) fail(file, `unknown review_status "${status}"`);
  const out: ContentReview = { review_status: status };
  for (const key of [
    "reviewer_name",
    "reviewer_license",
    "reviewed_at",
    "next_review_date",
    "source_citation",
  ] as const) {
    const v = meta[key]?.trim();
    if (v) out[key] = v;
  }
  return out;
}

/**
 * Format:
 *   --- front matter: doc_id, topic, title_en, title_sw, source_citation, review_status ... ---
 *   ## section-id | English title | Kiswahili title
 *   keywords: a, b, c
 *   ### en
 *   text
 *   ### sw
 *   text
 */
export function parseContextMarkdown(source: string, file = "context.md"): ParsedContext {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(source.replace(/\r\n/g, "\n"));
  if (!match) fail(file, "missing front matter");
  const meta: Record<string, string> = {};
  for (const line of match[1]!.split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  const docId = meta["doc_id"] ?? fail(file, "doc_id is required");
  if (!/^SS-[A-Z]+-\d{2}$/.test(docId)) fail(file, `doc_id "${docId}" must look like SS-CTX-01`);
  const topic = meta["topic"] as KnowledgeTopic;
  if (!TOPICS.includes(topic)) fail(file, `unknown topic "${meta["topic"]}"`);
  const citation = meta["source_citation"] ?? fail(file, "source_citation is required");
  const docReview = review({ ...meta, source_citation: citation }, file);
  const document: KnowledgeDocument = {
    doc_id: docId,
    topic,
    title: { en: meta["title_en"] ?? docId, sw: meta["title_sw"] ?? meta["title_en"] ?? docId },
    source_citation: citation,
    review: docReview,
  };

  const chunks: KnowledgeChunk[] = [];
  for (const block of match[2]!.split(/^## /m).slice(1)) {
    const [heading = "", ...rest] = block.split("\n");
    const [sectionId, titleEn, titleSw] = heading.split("|").map((s) => s.trim());
    if (!sectionId || !titleEn || !titleSw)
      fail(file, `section heading "${heading}" needs id | English | Kiswahili`);
    if (!/^[a-z0-9-]+$/.test(sectionId)) fail(file, `section id "${sectionId}" must be kebab-case`);
    const text = rest.join("\n");
    const keywords = (/^keywords:(.*)$/m.exec(text)?.[1] ?? "")
      .split(",")
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
    const parts = text.split(/^### (en|sw)[ \t]*$/m);
    const lang: Record<string, string> = {};
    for (let i = 1; i + 1 < parts.length; i += 2) lang[parts[i]!] = parts[i + 1]!.trim();
    const en = lang["en"];
    const sw = lang["sw"];
    if (!en || !sw) fail(file, `section "${sectionId}" needs both ### en and ### sw`);
    const id = `${docId}#${sectionId}`;
    if (chunks.some((c) => c.id === id)) fail(file, `duplicate section "${sectionId}"`);
    chunks.push({
      id,
      doc_id: docId,
      section_id: sectionId,
      topic,
      title: { en: titleEn, sw: titleSw },
      body: { en: en.replace(/\s+/g, " "), sw: sw.replace(/\s+/g, " ") },
      keywords,
      source_citation: citation,
      review: docReview,
    });
  }
  if (chunks.length === 0) fail(file, "no sections");
  return { document, chunks };
}

/** JSON context files hold one document: { document, chunks } with the same fields. */
export function parseContextJson(source: string, file = "context.json"): ParsedContext {
  const data = JSON.parse(source) as Partial<ParsedContext>;
  if (!data.document || !Array.isArray(data.chunks)) fail(file, "expected { document, chunks }");
  for (const c of data.chunks) {
    if (
      !c.id ||
      !c.doc_id ||
      !c.title?.en ||
      !c.title?.sw ||
      !c.body?.en ||
      !c.body?.sw ||
      !c.source_citation
    )
      fail(file, `chunk ${c.id ?? "?"} is missing fields`);
    if (!TOPICS.includes(c.topic)) fail(file, `chunk ${c.id} has unknown topic`);
  }
  return data as ParsedContext;
}
