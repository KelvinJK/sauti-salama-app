import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  impactCsv,
  impactEventSchema,
  impactEventTypes,
  impactJson,
  impactRegions,
  impactTopics,
  totalsBy,
  trackingDeclined,
  zoneOfRegion,
  type ImpactRow,
} from "@/lib/impact";
import { assistantTopic } from "@/lib/impact";
import { answerQuestion } from "@/lib/assistant-engine";

const sql = readFileSync(
  join(__dirname, "../../supabase/migrations/20261222000001_reviews_and_impact.sql"),
  "utf8",
);
const table = sql.slice(
  sql.indexOf("CREATE TABLE public.impact_events"),
  sql.indexOf("CREATE INDEX impact_events_date_idx"),
);
const checkList = (column: string) => {
  const m = table.match(
    new RegExp(
      `${column} text[^\\n]*CHECK \\(\\s*(?:${column} IS NULL OR )?${column} IN \\(([^)]*)\\)`,
      "s",
    ),
  );
  if (!m) throw new Error(`no CHECK list for ${column}`);
  return [...m[1]!.matchAll(/'([a-z_]+)'/g)].map((x) => x[1]).sort();
};

describe("impact counters hold no personal data", () => {
  it("the table has no user id, IP address, user agent or free-text column", () => {
    const columns = [...table.matchAll(/^\s{2}([a-z_]+)\s+(?:bigint|text|date)/gm)].map(
      (m) => m[1],
    );
    expect(columns.sort()).toEqual([
      "created_date",
      "event_type",
      "id",
      "language",
      "region",
      "topic",
    ]);
    expect(table).not.toMatch(/\b(user_id|ip_address|user_agent|session_id|query_text)\b/i);
  });

  it("every column is a fixed choice, and the database's lists match the app's", () => {
    expect(checkList("event_type")).toEqual([...impactEventTypes].sort());
    expect(checkList("topic")).toEqual([...impactTopics].sort());
    expect(checkList("region")).toEqual([...impactRegions].sort());
  });

  it("only the server writes and only admins read", () => {
    const policies = sql.slice(
      sql.indexOf("ALTER TABLE public.impact_events ENABLE ROW LEVEL SECURITY"),
      sql.indexOf("CREATE FUNCTION public.impact_summary"),
    );
    expect(policies).toMatch(/FOR SELECT TO authenticated\s+USING \(private\.is_admin\(\)\)/);
    expect(policies).not.toMatch(/FOR (INSERT|UPDATE|DELETE|ALL)/);
    expect(policies).toMatch(/REVOKE ALL ON public\.impact_events FROM anon, authenticated/);
  });

  it("drops anything that is not one of the fixed fields", () => {
    const parsed = impactEventSchema.parse({
      event_type: "learn_view",
      topic: "maternal",
      language: "sw",
      question: "nina damu nyingi",
      user_id: "abc",
    } as unknown);
    expect(Object.keys(parsed).sort()).toEqual(["event_type", "language", "topic"]);
    expect(impactEventSchema.safeParse({ event_type: "page_view", language: "en" }).success).toBe(
      false,
    );
    expect(
      impactEventSchema.safeParse({ event_type: "learn_view", topic: "free text", language: "en" })
        .success,
    ).toBe(false);
  });

  it("an assistant event records the kind of answer, never the question", () => {
    expect(assistantTopic(answerQuestion("I want to kill myself", "en"))).toBe("urgent");
    expect(assistantTopic(answerQuestion("what antibiotic dose should I take", "en"))).toBe(
      "refusal",
    );
    expect(assistantTopic(answerQuestion("best football team in Europe", "en"))).toBe("unanswered");
    expect(impactTopics).toContain(
      assistantTopic(answerQuestion("when should my baby get vaccines", "en")),
    );
  });

  it("respects Global Privacy Control and Do Not Track", () => {
    expect(trackingDeclined({ globalPrivacyControl: true })).toBe(true);
    expect(trackingDeclined({ doNotTrack: "1" })).toBe(true);
    expect(trackingDeclined({ doNotTrack: null })).toBe(false);
    expect(trackingDeclined(undefined)).toBe(true);
  });

  it("maps region names to broad zones", () => {
    expect(zoneOfRegion("Dar es Salaam")).toBe("dar_coastal");
    expect(zoneOfRegion("Mwanza")).toBe("lake");
    expect(zoneOfRegion("dodoma")).toBe("central");
    expect(zoneOfRegion("Nairobi")).toBeUndefined();
    expect(zoneOfRegion(null)).toBeUndefined();
  });
});

describe("partner exports", () => {
  const rows: ImpactRow[] = [
    {
      created_date: "2026-12-20",
      event_type: "learn_view",
      topic: "maternal",
      region: null,
      language: "sw",
      events: 12,
    },
    {
      created_date: "2026-12-20",
      event_type: "urgent_help_opened",
      topic: null,
      region: "dar_coastal",
      language: "en",
      events: 3,
    },
  ];

  it("CSV hides counts below 5", () => {
    const csv = impactCsv(rows);
    expect(csv.split("\r\n")[0]).toBe("date,event_type,topic,region,language,events");
    expect(csv).toContain("2026-12-20,learn_view,maternal,,sw,12");
    expect(csv).toContain("2026-12-20,urgent_help_opened,,dar_coastal,en,<5");
  });

  it("JSON hides counts below 5 and says what is collected", () => {
    const json = impactJson(
      rows,
      { from: "2026-12-01", to: "2026-12-21" },
      new Date("2026-12-22T00:00:00Z"),
    );
    expect(json.rows.map((r) => r.events)).toEqual([12, "<5"]);
    expect(json.note).toMatch(/No user ids/);
  });

  it("totals add up per dimension", () => {
    expect(totalsBy(rows, "language")).toEqual(
      new Map([
        ["sw", 12],
        ["en", 3],
      ]),
    );
    expect(totalsBy(rows, "region").get("unspecified")).toBe(12);
  });
});
