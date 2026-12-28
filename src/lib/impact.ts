import { z } from "zod";
import type { AssistantReply } from "./assistant-engine";
import { knowledgeChunks } from "./knowledge-base";

// Anonymous impact counters for partner and Ministry reporting. Each event is a fixed event type plus,
// at most, a fixed topic, a broad region and the app language. No user id, no IP address, no query
// text and nothing typed by the user is ever sent or stored.

export const impactEventTypes = [
  "learn_view",
  "nutrition_plan_generated",
  "assistant_query_topic",
  "urgent_help_opened",
  "facility_viewed",
  "referral_note_created",
] as const;
export type ImpactEventType = (typeof impactEventTypes)[number];

// Must match the CHECK constraint in supabase/migrations/20261222000001_reviews_and_impact.sql (a test compares them).
export const impactTopics = [
  // Article topics
  "reproductive",
  "menstrual",
  "maternal",
  "child",
  "nutrition",
  // Knowledge-base topics
  "clinical_safety",
  "child_nutrition",
  "mental_health",
  "gbv_safety",
  "care_navigation",
  // Assistant outcomes
  "urgent",
  "refusal",
  "unanswered",
  // Facility services
  "maternity",
  "antenatal",
  "postnatal",
  "family_planning",
  "child_health",
  "emergency",
] as const;
export type ImpactTopic = (typeof impactTopics)[number];

export const impactRegions = ["dar_coastal", "lake", "northern", "southern", "central"] as const;
export type ImpactRegion = (typeof impactRegions)[number];

export const impactEventSchema = z.object({
  event_type: z.enum(impactEventTypes),
  topic: z.enum(impactTopics).optional(),
  region: z.enum(impactRegions).optional(),
  language: z.enum(["en", "sw"]),
});
export type ImpactEvent = z.infer<typeof impactEventSchema>;

// Tanzania's administrative regions grouped into the five broad zones the nutrition planner uses.
const ZONES: Record<ImpactRegion, string[]> = {
  dar_coastal: [
    "dar es salaam",
    "pwani",
    "tanga",
    "lindi",
    "mtwara",
    "zanzibar",
    "unguja",
    "pemba",
  ],
  lake: ["mwanza", "kagera", "mara", "geita", "shinyanga", "simiyu", "kigoma"],
  northern: ["arusha", "kilimanjaro", "manyara"],
  southern: ["iringa", "mbeya", "njombe", "ruvuma", "songwe", "rukwa", "katavi", "morogoro"],
  central: ["dodoma", "singida", "tabora"],
};

/** The broad zone of a facility's region name, or undefined when it is not a known Tanzanian region. */
export function zoneOfRegion(region: string | null | undefined): ImpactRegion | undefined {
  const r = (region ?? "").trim().toLowerCase();
  if (!r) return undefined;
  return impactRegions.find((z) => ZONES[z].some((name) => r === name || r.startsWith(`${name} `)));
}

/** True when the browser asks not to be tracked (Global Privacy Control or Do Not Track). */
export function trackingDeclined(
  nav: { doNotTrack?: string | null; globalPrivacyControl?: boolean } | undefined,
): boolean {
  if (!nav) return true;
  return nav.globalPrivacyControl === true || nav.doNotTrack === "1" || nav.doNotTrack === "yes";
}

export function placeholder() {}
export function asTopic(value: string | null | undefined): ImpactTopic | undefined {
  return (impactTopics as readonly string[]).includes(value ?? "")
    ? (value as ImpactTopic)
    : undefined;
}

/** The topic of an assistant reply: what kind of answer it was, or the subject of its first source. Never the question. */
export function assistantTopic(reply: AssistantReply): ImpactTopic {
  if (reply.kind === "crisis") return "urgent";
  if (reply.kind === "refusal") return "refusal";
  if (reply.kind === "uncertain") return "unanswered";
  const first = reply.citations[0];
  const chunk = first ? knowledgeChunks.find((c) => c.id === first.chunk_id) : undefined;
  return asTopic(chunk?.topic) ?? "unanswered";
}

// ---------------------------------------------------------------------------
// Reporting
// ---------------------------------------------------------------------------

export type ImpactRow = {
  created_date: string;
  event_type: string;
  topic: string | null;
  region: string | null;
  language: string;
  events: number;
};

/** Counts below this are shown as "<5" in exports, so small groups cannot be singled out. */
export const SUPPRESS_BELOW = 5;

export function suppressed(n: number): number | "<5" {
  return n < SUPPRESS_BELOW ? "<5" : n;
}

export function totalsBy<K extends keyof ImpactRow>(
  rows: readonly ImpactRow[],
  key: K,
): Map<string, number> {
  const out = new Map<string, number>();
  for (const r of rows) {
    const k = String(r[key] ?? "unspecified");
    out.set(k, (out.get(k) ?? 0) + Number(r.events));
  }
  return new Map([...out.entries()].sort((a, b) => b[1] - a[1]));
}

function csvCell(v: string | number): string {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Daily rows for partners, with small counts suppressed. */
export function impactCsv(rows: readonly ImpactRow[]): string {
  const head = ["date", "event_type", "topic", "region", "language", "events"];
  const lines = rows.map((r) =>
    [
      r.created_date,
      r.event_type,
      r.topic ?? "",
      r.region ?? "",
      r.language,
      suppressed(Number(r.events)),
    ]
      .map(csvCell)
      .join(","),
  );
  return [head.join(","), ...lines].join("\r\n") + "\r\n";
}

export function impactJson(
  rows: readonly ImpactRow[],
  period: { from: string; to: string },
  now = new Date(),
) {
  return {
    source: "Sauti Salama anonymous impact counters",
    note: `No user ids, IP addresses or typed text are collected. Counts below ${SUPPRESS_BELOW} are shown as "<5".`,
    period,
    generated_at: now.toISOString(),
    rows: rows.map((r) => ({ ...r, events: suppressed(Number(r.events)) })),
  };
}
