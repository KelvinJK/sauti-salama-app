import type { KnowledgeChunk } from "./types";

// Bilingual (English / Kiswahili) BM25 retriever. Runs on-device in a few milliseconds and never
// leaves the phone. Titles and keywords weigh more than body text.

const STOPWORDS = new Set(
  // English
  (
    "a an the and or but if of to in on at for from by with about as is are was were be been being am do does did " +
    "i me my mine we our you your he she it its they them their this that these those what which who whom whose " +
    "how when where why can could should would will shall may might must have has had not no yes so than then there " +
    "here just also very too more most some any all each other into over under up down out off again please tell know " +
    "want need get got give make help thing things there's what's i'm im it's dont don't doesnt doesn't " +
    // Kiswahili
    "na ya wa za la cha vya kwa ni je nini gani jinsi vipi kama au lakini pia sana hii hiyo hizi hizo huyu huyo " +
    "mimi wewe yeye sisi ninyi wao yangu yako yake wangu wako wake changu chako chake zangu zako zake kuhusu kwenye " +
    "katika hadi tu bado ndiyo hapana nataka naomba niambie nieleze tafadhali kwamba ili ambaye ambayo ambao"
  ).split(" "),
);

/** Lowercase, strip accents and punctuation, drop stopwords, light English stemming. */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, "")
    .split(/[^a-z0-9]+/)
    .filter((t) => t && !STOPWORDS.has(t))
    .map(stem);
}

function stem(t: string): string {
  if (/^\d+$/.test(t) || t.length <= 4) return t;
  if (t.endsWith("ies")) return `${t.slice(0, -3)}y`;
  if (t.endsWith("ing") && t.length > 6) return t.slice(0, -3);
  if (t.endsWith("s") && !t.endsWith("ss") && !t.endsWith("us")) return t.slice(0, -1);
  return t;
}

type Doc = { chunk: KnowledgeChunk; tf: Map<string, number>; length: number };
export type Hit = { chunk: KnowledgeChunk; score: number; matched: string[] };

const K1 = 1.2;
const B = 0.75;
const TITLE_WEIGHT = 3;
const KEYWORD_WEIGHT = 3;

export class Retriever {
  private docs: Doc[];
  private df = new Map<string, number>();
  private avgLength: number;

  constructor(chunks: KnowledgeChunk[]) {
    this.docs = chunks.map((chunk) => {
      const tf = new Map<string, number>();
      const add = (text: string, weight: number) => {
        for (const t of tokenize(text)) tf.set(t, (tf.get(t) ?? 0) + weight);
      };
      add(`${chunk.title.en} ${chunk.title.sw}`, TITLE_WEIGHT);
      add(chunk.keywords.join(" "), KEYWORD_WEIGHT);
      add(`${chunk.body.en} ${chunk.body.sw}`, 1);
      let length = 0;
      for (const v of tf.values()) length += v;
      return { chunk, tf, length };
    });
    for (const d of this.docs)
      for (const t of d.tf.keys()) this.df.set(t, (this.df.get(t) ?? 0) + 1);
    this.avgLength = this.docs.reduce((n, d) => n + d.length, 0) / Math.max(1, this.docs.length);
  }

  search(query: string, k = 3): Hit[] {
    const terms = [...new Set(tokenize(query))];
    if (terms.length === 0) return [];
    const n = this.docs.length;
    const hits: Hit[] = [];
    for (const d of this.docs) {
      let score = 0;
      const matched: string[] = [];
      for (const t of terms) {
        const f = d.tf.get(t);
        if (!f) continue;
        const df = this.df.get(t) ?? 0;
        const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
        score += idf * ((f * (K1 + 1)) / (f + K1 * (1 - B + (B * d.length) / this.avgLength)));
        matched.push(t);
      }
      if (score > 0) hits.push({ chunk: d.chunk, score, matched });
    }
    // Deterministic: ties broken by id.
    return hits
      .sort((a, b) => b.score - a.score || a.chunk.id.localeCompare(b.chunk.id))
      .slice(0, k);
  }

  /** Share of the query's content words found in the hit: guards against one generic word matching. */
  static coverage(query: string, hit: Hit): number {
    const terms = new Set(tokenize(query));
    return terms.size ? hit.matched.length / terms.size : 0;
  }
}
