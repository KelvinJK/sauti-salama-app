// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ACCOUNT_EXPORT_TABLES, PROFILE_TABLE, buildDeviceExport } from "@/lib/account-export";
import { recordKinds } from "@/lib/app-model";
import {
  deriveKey,
  deviceVaultKeys,
  makeDeviceRecord,
  mutateDeviceRecords,
  readDeviceNutrition,
  readDeviceRecords,
  unlockVault,
  vaultConfigured,
  wipeDeviceVault,
  writeDeviceNutrition,
} from "@/lib/device-vault";

const migrations = readdirSync(join(process.cwd(), "supabase/migrations"))
  .filter((f) => f.endsWith(".sql"))
  .map((f) => readFileSync(join(process.cwd(), "supabase/migrations", f), "utf8"))
  .join("\n");

/** Tables whose CREATE TABLE body has a user_id column. */
function userOwnedTables(sql: string) {
  const out = new Set<string>();
  const re = /CREATE TABLE (?:IF NOT EXISTS )?(?:public\.)?([a-z_]+)\s*\(([\s\S]*?)\n\);/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(sql))) if (/^\s*user_id\s+uuid/m.test(m[2]!)) out.add(m[1]!);
  return out;
}

describe("Download my data (account)", () => {
  it("covers every table that holds a person's own rows", () => {
    const owned = userOwnedTables(migrations);
    expect(owned.size).toBeGreaterThanOrEqual(4);
    const exported = new Set<string>(ACCOUNT_EXPORT_TABLES.map((t) => t.table));
    for (const table of owned)
      expect(exported, `${table} is missing from the export`).toContain(table);
  });

  it("includes Sprint 2 nutrition profiles and timetables, and the profile", () => {
    const keys = ACCOUNT_EXPORT_TABLES.map((t) => t.key);
    expect(keys).toEqual(
      expect.arrayContaining(["records", "nutrition_profiles", "weekly_timetables", "roles"]),
    );
    expect(PROFILE_TABLE).toBe("profiles");
    expect(migrations).toMatch(/CREATE TABLE public\.profiles/);
  });

  it("stores every record kind in health_records, which is exported", () => {
    // The kind column has no narrower check than the app's list, so all kinds land in one table.
    expect(ACCOUNT_EXPORT_TABLES.find((t) => t.table === "health_records")).toBeTruthy();
    expect(recordKinds).toEqual([
      "cycle",
      "pregnancy",
      "antenatal",
      "postnatal",
      "child",
      "growth",
      "journal",
    ]);
  });
});

describe("Device vault: download and delete", () => {
  const owner = "guest";
  const PIN = "135790";

  async function seed() {
    const key = await unlockVault(owner, PIN, PIN);
    const rows = recordKinds.map((kind) =>
      makeDeviceRecord({
        kind,
        record_date: "2026-12-01",
        title: `A ${kind}`,
        details: { notes: "private" },
      }),
    );
    await mutateDeviceRecords(owner, key, () => rows);
    await writeDeviceNutrition(owner, key, {
      profile: { age_months: 9 },
      timetable: { week_start: "2026-12-21" },
    });
    return key;
  }

  it("exports every record kind and the meal plan held on the device", async () => {
    const key = await seed();
    const records = await readDeviceRecords(owner, key);
    const nutrition = await readDeviceNutrition(owner, key);
    const file = buildDeviceExport(owner, records, nutrition, new Date("2026-12-21T10:00:00Z"));
    expect(new Set(file.records.map((r) => (r as { kind: string }).kind))).toEqual(
      new Set(recordKinds),
    );
    expect(file.nutrition).toMatchObject({ profile: { age_months: 9 } });
    expect(file.exported_at).toBe("2026-12-21T10:00:00.000Z");
    await wipeDeviceVault(owner);
  });

  it("wipes every vault entry for the owner and leaves other owners alone", async () => {
    await seed();
    const other = "user-123";
    await unlockVault(other, PIN, PIN);
    expect(await deviceVaultKeys(owner)).toEqual(
      expect.arrayContaining(["guest:meta", "guest:records", "guest:nutrition"]),
    );

    await wipeDeviceVault(owner);

    expect(await deviceVaultKeys(owner)).toEqual([]);
    expect(await vaultConfigured(owner)).toBe(false);
    expect(await vaultConfigured(other)).toBe(true);
    await wipeDeviceVault(other);
  });

  it("leaves nothing an old PIN can open, and a fresh PIN starts empty", async () => {
    await seed();
    await wipeDeviceVault(owner);
    const fresh = await unlockVault(owner, "246802", "246802");
    expect(await readDeviceRecords(owner, fresh)).toEqual([]);
    expect(await readDeviceNutrition(owner, fresh)).toBeNull();
    // The old key no longer matches anything stored.
    const stale = await deriveKey(PIN, new Uint8Array(16));
    await expect(readDeviceRecords(owner, stale)).resolves.toEqual([]);
    await wipeDeviceVault(owner);
  });
});
