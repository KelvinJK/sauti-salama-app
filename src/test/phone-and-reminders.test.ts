import { describe, expect, it } from "vitest";
import { normalizeTzPhone } from "@/lib/phone";
import {
  ANC_CONTACT_WEEKS,
  antenatalSchedule,
  dueDateFromLmp,
  immunizationSchedule,
  toIcs,
} from "@/lib/care-reminders";

describe("Tanzania phone numbers", () => {
  it.each([
    ["0712345678", "+255712345678"],
    ["0612 345 678", "+255612345678"],
    ["+255 712 345 678", "+255712345678"],
    ["255712345678", "+255712345678"],
    ["712-345-678", "+255712345678"],
  ])("normalizes %s", (input, e164) => {
    const r = normalizeTzPhone(input);
    expect(r.ok && r.e164).toBe(e164);
  });

  it("formats a readable display number", () => {
    const r = normalizeTzPhone("0712345678");
    expect(r.ok && r.display).toBe("+255 712 345 678");
  });

  it.each(["", "071234567", "07123456789", "+254712345678", "0222123456", "abc"])(
    "rejects %j with bilingual help",
    (input) => {
      const r = normalizeTzPhone(input);
      expect(r.ok).toBe(false);
      if (!r.ok) {
        expect(r.error.en.length).toBeGreaterThan(5);
        expect(r.error.sw.length).toBeGreaterThan(5);
      }
    },
  );
});

describe("Antenatal reminders (WHO 8 contacts)", () => {
  it("works out the due date from the last period", () => {
    expect(dueDateFromLmp("2026-03-01")).toBe("2026-12-06");
    expect(dueDateFromLmp("2026-02-30")).toBeNull();
  });

  it("schedules all 8 contacts early in pregnancy", () => {
    // Due 2027-08-01 -> week 0 is 2026-10-25; on 2026-11-01 she is 1 week pregnant.
    const s = antenatalSchedule("2027-08-01", "2026-11-01")!;
    expect(s).toHaveLength(8);
    expect(s.map((r) => r.date)).toEqual(
      ANC_CONTACT_WEEKS.map((w) =>
        new Date(Date.UTC(2026, 9, 25) + w * 7 * 86_400_000).toISOString().slice(0, 10),
      ),
    );
    expect(s[0]!.title.sw).toMatch(/Kliniki ya wajawazito 1 kati ya 8/);
  });

  it("books an overdue first contact for today and drops past ones", () => {
    // Week 0 2026-03-01; on 2026-07-26 (week 21) contacts at 12 and 20 weeks are past.
    const s = antenatalSchedule("2026-12-06", "2026-07-26")!;
    expect(s[0]!.id).toBe("anc-1");
    expect(s[0]!.date).toBe("2026-07-26");
    expect(s.map((r) => r.id)).not.toContain("anc-2");
    expect(s.at(-1)!.id).toBe("anc-8");
  });

  it("refuses dates that are not a current pregnancy", () => {
    expect(antenatalSchedule("2020-01-01", "2026-12-21")).toBeNull();
    expect(antenatalSchedule("2028-12-01", "2026-12-21")).toBeNull();
    expect(antenatalSchedule("not-a-date", "2026-12-21")).toBeNull();
  });
});

describe("Tanzania EPI reminders", () => {
  it("follows the child health card milestones", () => {
    const s = immunizationSchedule("2026-01-31", "2026-01-31", true)!;
    expect(s.map((r) => [r.id, r.date])).toEqual([
      ["epi-birth", "2026-01-31"],
      ["epi-6w", "2026-03-14"],
      ["epi-10w", "2026-04-11"],
      ["epi-14w", "2026-05-09"],
      ["epi-9m", "2026-10-31"],
      ["epi-18m", "2027-07-31"],
    ]);
    expect(s[4]!.detail.en).toMatch(/Measles-rubella/);
    expect(s[4]!.detail.sw).toMatch(/Surua/);
  });

  it("clamps month ends and skips past doses by default", () => {
    const s = immunizationSchedule("2026-05-31", "2026-12-21")!;
    expect(s.map((r) => r.id)).toEqual(["epi-9m", "epi-18m"]);
    expect(s[0]!.date).toBe("2027-02-28");
  });

  it("asks for health-worker confirmation and rejects future births", () => {
    const s = immunizationSchedule("2026-12-01", "2026-12-21")!;
    expect(
      s.every((r) => /health worker/.test(r.detail.en) && /Mhudumu wa afya/.test(r.detail.sw)),
    ).toBe(true);
    expect(immunizationSchedule("2027-01-01", "2026-12-21")).toBeNull();
  });
});

describe(".ics calendar export", () => {
  const reminders = immunizationSchedule("2026-12-01", "2026-12-21")!;
  const now = new Date("2026-12-21T08:00:00Z");

  it("is a valid all-day calendar with CRLF lines and a day-before alarm", () => {
    const ics = toIcs(reminders, {
      lang: "en",
      discreet: false,
      calendarName: "Child vaccinations",
      now,
      uidSeed: "epi-x",
    });
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).not.toMatch(/[^\r]\n/);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(reminders.length);
    expect(ics).toContain("DTSTART;VALUE=DATE:20270112");
    expect(ics).toContain("DTEND;VALUE=DATE:20270113");
    expect(ics).toContain("TRIGGER:-PT15H");
    expect(ics).toContain("DTSTAMP:20261221T080000Z");
    expect(ics).toContain("UID:epi-x-epi-6w-20270112@sautisalama.health");
  });

  it("escapes text and folds long lines at 75 octets", () => {
    const ics = toIcs(reminders, {
      lang: "sw",
      discreet: false,
      calendarName: "Chanjo; mtoto, A",
      now,
    });
    expect(ics).toContain("X-WR-CALNAME:Chanjo\\; mtoto\\, A");
    for (const line of ics.split("\r\n"))
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(ics).toMatch(/\r\n [^\r]/); // continuation lines exist
    const unfolded = ics.replace(/\r\n /g, "");
    expect(unfolded).toContain("SUMMARY:Chanjo ya mtoto (wiki 6)");
  });

  it("discreet mode hides health details", () => {
    const ics = toIcs(reminders, { lang: "en", discreet: true, calendarName: "Reminders", now });
    expect(ics).toContain("SUMMARY:Clinic visit");
    expect(ics).not.toMatch(/DESCRIPTION:(?!Clinic visit)/);
    expect(ics).not.toMatch(/vaccin|polio|measles/i);
  });
});
