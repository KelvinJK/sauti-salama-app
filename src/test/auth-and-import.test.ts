import { describe, expect, it, vi, beforeEach } from "vitest";
import type { DeviceRecord } from "@/lib/device-vault";

let store: DeviceRecord[] = [];
let nutrition: unknown = null;
vi.mock("@/lib/device-vault", () => ({
  readDeviceNutrition: async () => structuredClone(nutrition),
  writeDeviceNutrition: async (_o: string, _k: CryptoKey, v: unknown) => {
    nutrition = structuredClone(v);
  },
  clearDeviceNutrition: async () => {
    nutrition = null;
  },
  readDeviceRecords: async () => structuredClone(store),
  mutateDeviceRecords: async (
    _o: string,
    _k: CryptoKey,
    t: (r: DeviceRecord[]) => DeviceRecord[],
  ) => {
    store = t(structuredClone(store));
    return store;
  },
}));
const { moveDeviceRecordsToAccount } = await import("@/lib/device-import");
const { pendingRegistration, signupMetadata } = await import("@/lib/auth-signup");

const CHILD = "11111111-1111-4111-8111-111111111111";
const key = {} as CryptoKey;

describe("Moving guest device records into an account", () => {
  beforeEach(() => {
    nutrition = null;
    store = [
      {
        id: "22222222-2222-4222-8222-222222222222",
        kind: "growth",
        record_date: "2026-12-01",
        title: "Weigh-in",
        details: { notes: "", child_id: CHILD, weight: 7, height: 65 },
      },
      {
        id: CHILD,
        kind: "child",
        record_date: "2026-06-01",
        title: "Baby",
        details: { notes: "" },
      },
      {
        id: "33333333-3333-4333-8333-333333333333",
        kind: "journal",
        record_date: "2026-12-02",
        title: "Note",
        details: { notes: "private" },
      },
    ];
  });
  it("saves children first, re-points growth entries, and empties the device", async () => {
    const saved: Array<{ kind: string; details: Record<string, unknown> }> = [];
    const moved = await moveDeviceRecordsToAccount(key, async (input) => {
      saved.push(input);
      return {
        id: input.kind === "child" ? "44444444-4444-4444-8444-444444444444" : crypto.randomUUID(),
      };
    });
    expect(moved).toEqual({ records: 3, nutrition: 0 });
    expect(saved[0]?.kind).toBe("child");
    expect(saved.find((r) => r.kind === "growth")?.details["child_id"]).toBe(
      "44444444-4444-4444-8444-444444444444",
    );
    expect(store).toEqual([]);
  });
  it("keeps unsaved records on the device when the account save fails, without duplicating saved ones", async () => {
    let calls = 0;
    await expect(
      moveDeviceRecordsToAccount(key, async (input) => {
        calls += 1;
        if (input.kind === "journal") throw new Error("offline");
        return { id: "44444444-4444-4444-8444-444444444444" };
      }),
    ).rejects.toThrow("offline");
    expect(calls).toBeGreaterThan(1);
    expect(store.map((r) => r.kind).sort()).toEqual(["journal"]);
  });
});

describe("Moving a guest's child meal plan into an account", () => {
  const intake = {
    age_months: 9,
    breastfeeding_status: "partial",
    allergies: ["peanut"],
    budget_tier: "low",
    region: "lake",
    has_fridge: false,
    pantry_items: [],
  };
  beforeEach(() => {
    store = [
      {
        id: CHILD,
        kind: "child",
        record_date: "2026-03-01",
        title: "Baby",
        details: { notes: "" },
      },
    ];
    nutrition = {
      profile: {
        ...intake,
        id: "55555555-5555-4555-8555-555555555555",
        child_record_id: CHILD,
        updated_at: "2026-12-20T00:00:00Z",
      },
      timetable: {
        id: "x",
        profile_id: "y",
        week_start: "2026-12-21",
        age_band: "9-11m",
        language: "sw",
      },
    };
  });

  it("re-points the plan at the saved child, saves it, then clears the device copy", async () => {
    const plans: Array<Record<string, unknown>> = [];
    const moved = await moveDeviceRecordsToAccount(
      key,
      async () => ({ id: "44444444-4444-4444-8444-444444444444" }),
      "guest",
      async (input) => {
        plans.push(input as unknown as Record<string, unknown>);
      },
    );
    expect(moved).toEqual({ records: 1, nutrition: 1 });
    expect(plans).toHaveLength(1);
    expect(plans[0]).toMatchObject({
      profile_id: null,
      child_record_id: "44444444-4444-4444-8444-444444444444",
      language: "sw",
      week_start: "2026-12-21",
      intake,
    });
    expect(nutrition).toBeNull();
    expect(store).toEqual([]);
  });

  it("keeps the plan on the device if the account save fails", async () => {
    await expect(
      moveDeviceRecordsToAccount(
        key,
        async () => ({ id: "44444444-4444-4444-8444-444444444444" }),
        "guest",
        async () => {
          throw new Error("offline");
        },
      ),
    ).rejects.toThrow("offline");
    expect(nutrition).toMatchObject({
      profile: { child_record_id: "44444444-4444-4444-8444-444444444444" },
    });
  });
});

describe("Finishing registration from sign-up details", () => {
  it("fills an empty profile from the sign-up form", () => {
    expect(
      pendingRegistration(signupMetadata("1990-05-04", "sw"), "amina@example.com", {
        display_name: "",
        birth_date: null,
        terms_accepted_at: null,
      }),
    ).toEqual({
      display_name: "amina",
      language: "sw",
      birth_date: "1990-05-04",
      acceptTerms: true,
    });
  });
  it("does nothing for a completed profile, a minor, or missing consent", () => {
    expect(
      pendingRegistration(signupMetadata("1990-05-04", "en"), "a@b.c", {
        birth_date: "1990-05-04",
        terms_accepted_at: "2026-01-01",
      }),
    ).toBeNull();
    expect(pendingRegistration(signupMetadata("2015-01-01", "en"), "a@b.c", null)).toBeNull();
    expect(pendingRegistration({ birth_date: "1990-05-04" }, "a@b.c", null)).toBeNull();
  });
});
