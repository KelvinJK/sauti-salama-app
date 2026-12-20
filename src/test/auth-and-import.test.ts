import { describe, expect, it, vi, beforeEach } from "vitest";
import type { DeviceRecord } from "@/lib/device-vault";

let store: DeviceRecord[] = [];
vi.mock("@/lib/device-vault", () => ({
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
    expect(moved).toBe(3);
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
