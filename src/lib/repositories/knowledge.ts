// Runs in the browser bundle, in server functions and in scripts/ingest-context.ts (plain Node),
// so it has no runtime imports from the app.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ParsedContext } from "../knowledge-base/parse";

/**
 * The knowledge base. The on-device index (src/lib/knowledge-base) is the default and works offline;
 * these calls keep the server copy (knowledge_documents, knowledge_chunks) in step for server-side search.
 */
export const knowledgeRepo = {
  /** Replaces the server copy with the parsed context files. Needs a service-role client. */
  async upsertCorpus(
    db: SupabaseClient,
    parsed: ParsedContext[],
  ): Promise<{ documents: number; chunks: number }> {
    const docs = parsed.map(({ document: d }) => ({
      id: d.doc_id,
      topic: d.topic,
      title_en: d.title.en,
      title_sw: d.title.sw,
      source_citation: d.source_citation,
      review_status: d.review.review_status,
      reviewer_name: d.review.reviewer_name ?? null,
      reviewer_license: d.review.reviewer_license ?? null,
      reviewed_at: d.review.reviewed_at ?? null,
      next_review_date: d.review.next_review_date ?? null,
    }));
    const chunks = parsed.flatMap((p) =>
      p.chunks.map((c) => ({
        id: c.id,
        doc_id: c.doc_id,
        section_id: c.section_id,
        topic: c.topic,
        title_en: c.title.en,
        title_sw: c.title.sw,
        body_en: c.body.en,
        body_sw: c.body.sw,
        keywords: c.keywords,
        source_citation: c.source_citation,
        review_status: c.review.review_status,
      })),
    );
    const d = await db.from("knowledge_documents").upsert(docs, { onConflict: "id" });
    if (d.error) throw new Error(`knowledge_documents: ${d.error.message}`);
    const c = await db.from("knowledge_chunks").upsert(chunks, { onConflict: "id" });
    if (c.error) throw new Error(`knowledge_chunks: ${c.error.message}`);
    // Remove sections that no longer exist in the context files.
    const keep = chunks.map((x) => x.id);
    const del = await db
      .from("knowledge_chunks")
      .delete()
      .in(
        "doc_id",
        docs.map((x) => x.id),
      )
      .not("id", "in", `(${keep.map((id) => `"${id}"`).join(",")})`);
    if (del.error) throw new Error(`knowledge_chunks cleanup: ${del.error.message}`);
    return { documents: docs.length, chunks: chunks.length };
  },
};
