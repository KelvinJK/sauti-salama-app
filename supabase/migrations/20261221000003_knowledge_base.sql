-- Sprint 3: assistant knowledge base, ready for server-side retrieval.
-- Filled by `npm run ingest:context` (service role). The app ships the same content on-device,
-- so this is only read when the optional server-side grounded answers are turned on.

CREATE TABLE public.knowledge_documents (
  id text PRIMARY KEY CHECK (id ~ '^SS-[A-Z]+-[0-9]{2}$'),
  topic text NOT NULL CHECK (topic IN ('clinical_safety','reproductive','maternal','child_nutrition','mental_health','gbv_safety','care_navigation')),
  title_en text NOT NULL,
  title_sw text NOT NULL,
  source_citation text NOT NULL,
  review_status text NOT NULL DEFAULT 'draft' CHECK (review_status IN ('draft','in_review','approved')),
  reviewer_name text,
  reviewer_license text,
  reviewed_at date,
  next_review_date date,
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- Approved content must name its reviewer, licence and date.
  CONSTRAINT approved_has_reviewer CHECK (review_status <> 'approved' OR (reviewer_name IS NOT NULL AND reviewer_license IS NOT NULL AND reviewed_at IS NOT NULL))
);

-- Generated columns need immutable functions; array_to_string is only stable, so wrap it.
CREATE FUNCTION private.keywords_text(words text[]) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE SET search_path = '' AS $$ SELECT pg_catalog.array_to_string(words, ' ') $$;

CREATE TABLE public.knowledge_chunks (
  id text PRIMARY KEY,
  doc_id text NOT NULL REFERENCES public.knowledge_documents(id) ON DELETE CASCADE,
  section_id text NOT NULL,
  topic text NOT NULL CHECK (topic IN ('clinical_safety','reproductive','maternal','child_nutrition','mental_health','gbv_safety','care_navigation')),
  title_en text NOT NULL,
  title_sw text NOT NULL,
  body_en text NOT NULL,
  body_sw text NOT NULL,
  keywords text[] NOT NULL DEFAULT '{}',
  source_citation text NOT NULL,
  review_status text NOT NULL DEFAULT 'draft' CHECK (review_status IN ('draft','in_review','approved')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- 'simple' config: no English stemming, so Kiswahili words index as written.
  fts tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('simple'::regconfig, coalesce(title_en,'') || ' ' || coalesce(title_sw,'') || ' ' || private.keywords_text(keywords)), 'A') ||
    setweight(to_tsvector('simple'::regconfig, coalesce(body_en,'') || ' ' || coalesce(body_sw,'')), 'B')
  ) STORED,
  UNIQUE (doc_id, section_id)
);
CREATE INDEX knowledge_chunks_fts ON public.knowledge_chunks USING gin (fts);
CREATE INDEX knowledge_chunks_status ON public.knowledge_chunks (review_status, topic);

-- Embeddings only where pgvector is available; nothing else depends on it.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'vector') THEN
    CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;
    ALTER TABLE public.knowledge_chunks ADD COLUMN IF NOT EXISTS embedding extensions.vector(1024);
    CREATE INDEX IF NOT EXISTS knowledge_chunks_embedding ON public.knowledge_chunks USING hnsw (embedding extensions.vector_cosine_ops);
  END IF;
END $$;

-- Educational content is public by design (it also ships inside the app), so anyone may read it.
-- Only the service role (ingest) and admins may change it.
ALTER TABLE public.knowledge_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_chunks ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.knowledge_documents, public.knowledge_chunks TO anon, authenticated;
GRANT ALL ON public.knowledge_documents, public.knowledge_chunks TO service_role;
CREATE POLICY read_knowledge_documents ON public.knowledge_documents FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY read_knowledge_chunks ON public.knowledge_chunks FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY admins_manage_knowledge_documents ON public.knowledge_documents FOR ALL TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());
CREATE POLICY admins_manage_knowledge_chunks ON public.knowledge_chunks FOR ALL TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());
GRANT INSERT, UPDATE, DELETE ON public.knowledge_documents, public.knowledge_chunks TO authenticated;

-- Full-text search with review-status filtering, for the server-side retriever.
CREATE FUNCTION public.search_knowledge(query text, statuses text[] DEFAULT ARRAY['draft','in_review','approved'], match_count int DEFAULT 5)
RETURNS TABLE (id text, doc_id text, section_id text, topic text, title_en text, title_sw text, body_en text, body_sw text, source_citation text, review_status text, rank real)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT c.id, c.doc_id, c.section_id, c.topic, c.title_en, c.title_sw, c.body_en, c.body_sw, c.source_citation, c.review_status,
         ts_rank(c.fts, websearch_to_tsquery('simple'::regconfig, query)) AS rank
  FROM public.knowledge_chunks c
  WHERE c.review_status = ANY (statuses) AND c.fts @@ websearch_to_tsquery('simple'::regconfig, query)
  ORDER BY rank DESC
  LIMIT least(greatest(match_count, 1), 20);
$$;
GRANT EXECUTE ON FUNCTION public.search_knowledge(text, text[], int) TO anon, authenticated, service_role;
