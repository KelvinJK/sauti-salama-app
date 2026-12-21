import { describe, expect, it } from "vitest";
import { estimateNextPeriod, estimatedDays } from "@/lib/cycle-estimate";

describe("Next period estimate", () => {
  it("needs at least two logged periods", () => {
    expect(estimateNextPeriod([], "2026-12-20")).toBeNull();
    expect(estimateNextPeriod(["2026-12-01", "2026-12-02", "2026-12-03"], "2026-12-20")).toBeNull();
  });
  it("averages observed cycle lengths from period start days", () => {
    const logged = ["2026-10-01", "2026-10-02", "2026-10-29", "2026-10-30", "2026-11-28"];
    expect(estimateNextPeriod(logged, "2026-12-20")).toEqual({
      daysUntil: 7,
      cycleLength: 29,
      cyclesUsed: 2,
      nextStart: "2026-12-27",
      periodLength: 2,
    });
  });
  it("lists the estimated days for the calendar", () => {
    const est = estimateNextPeriod(
      ["2026-10-01", "2026-10-02", "2026-10-03", "2026-10-29", "2026-10-30", "2026-10-31"],
      "2026-11-20",
    );
    expect(estimatedDays(est)).toEqual(["2026-11-26", "2026-11-27", "2026-11-28"]);
    expect(estimatedDays(null)).toEqual([]);
  });
  it("rolls past a missed estimate instead of showing a negative number", () => {
    expect(
      estimateNextPeriod(["2026-09-01", "2026-09-29"], "2026-12-20")?.daysUntil,
    ).toBeGreaterThanOrEqual(0);
  });
  it("ignores implausible gaps such as a single stray entry", () => {
    expect(estimateNextPeriod(["2026-12-01", "2026-12-05"], "2026-12-20")).toBeNull();
  });
});
