import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { seasonalTheme } from "@/lib/seasonal";

describe("seasonal theme flag", () => {
  const dec = new Date("2026-12-21T12:00:00");
  const jan = new Date("2027-01-05T12:00:00");
  it("none always hides the holiday graphics", () => {
    expect(seasonalTheme("none", dec)).toBe("none");
    expect(seasonalTheme("off", dec)).toBe("none");
  });
  it("december always shows them", () => {
    expect(seasonalTheme("december", jan)).toBe("december");
  });
  it("auto or unset shows them in December only", () => {
    expect(seasonalTheme(undefined, dec)).toBe("december");
    expect(seasonalTheme("auto", jan)).toBe("none");
  });
});

describe("content_reviews audit table", () => {
  const sql = readFileSync(
    join(__dirname, "../../supabase/migrations/20261222000001_reviews_and_impact.sql"),
    "utf8",
  );
  const section = sql.slice(
    sql.indexOf("CREATE TABLE public.content_reviews"),
    sql.indexOf("CREATE FUNCTION public.published_content_reviews"),
  );

  it("is append-only: no update or delete policy, and no update/delete grant", () => {
    expect(section).not.toMatch(/FOR (UPDATE|DELETE|ALL)/);
    expect(section).toMatch(/GRANT SELECT, INSERT ON public\.content_reviews TO authenticated/);
    expect(section).toMatch(/REVOKE ALL ON public\.content_reviews FROM anon, authenticated;/);
  });

  it("only admins and clinicians record decisions, as themselves, dated today", () => {
    expect(section).toMatch(
      /WITH CHECK \(private\.is_reviewer\(\) AND reviewed_by = auth\.uid\(\) AND reviewed_at = CURRENT_DATE\)/,
    );
    expect(sql).toMatch(/role IN \('admin', 'clinician'\)/);
  });

  it("the public view of decisions leaves out who pressed the button and the private notes", () => {
    const fn = sql.slice(
      sql.indexOf("CREATE FUNCTION public.published_content_reviews"),
      sql.indexOf("-- impact_events"),
    );
    const returns = fn.slice(fn.indexOf("RETURNS TABLE"), fn.indexOf("LANGUAGE"));
    expect(returns).not.toMatch(/reviewed_by|review_notes/);
  });
});
