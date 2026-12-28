// The single list of what "Download my data" contains. Every table that holds a person's
// own rows must be here; src/test/privacy-and-export.test.ts fails if a migration adds one
// that is not. PDPA 2022 gives people the right to a copy of all their personal data.

/** Tables keyed by user_id, and the name each takes in the export file. */
export const ACCOUNT_EXPORT_TABLES = [
  { table: "health_records", key: "records", order: "id" },
  { table: "child_nutrition_profiles", key: "nutrition_profiles", order: "updated_at" },
  { table: "weekly_timetables", key: "weekly_timetables", order: "created_at" },
  { table: "user_roles", key: "roles", order: "role" },
] as const;

/** The profile row is keyed by id = auth user id rather than user_id. */
export const PROFILE_TABLE = "profiles";

export type DeviceExport = {
  source: "this-device";
  owner: string;
  records: unknown[];
  nutrition: unknown | null;
  exported_at: string;
};

/** What a guest's "Download data on this device" file contains: everything in the vault. */
export function buildDeviceExport(
  owner: string,
  records: unknown[],
  nutrition: unknown | null,
  now = new Date(),
): DeviceExport {
  return { source: "this-device", owner, records, nutrition, exported_at: now.toISOString() };
}
