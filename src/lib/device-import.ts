import { recordSchema } from "./app-model";
import {
  clearDeviceNutrition,
  mutateDeviceRecords,
  readDeviceNutrition,
  readDeviceRecords,
  writeDeviceNutrition,
  type DeviceRecord,
} from "./device-vault";
import {
  nutritionIntakeSchema,
  weekStart,
  type SaveNutritionInput,
  type SavedNutrition,
} from "./nutrition-model";

export const GUEST_OWNER = "guest";

type SaveRecord = (input: ReturnType<typeof recordSchema.parse>) => Promise<{ id: string }>;
type SaveNutrition = (input: SaveNutritionInput) => Promise<unknown>;

export type MoveResult = { records: number; nutrition: number };

/** Whether this device still holds anything to move. */
export async function deviceHasData(key: CryptoKey, owner = GUEST_OWNER) {
  const [records, nutrition] = await Promise.all([
    readDeviceRecords(owner, key),
    readDeviceNutrition<SavedNutrition>(owner, key),
  ]);
  return records.length > 0 || !!nutrition?.profile;
}

// Moves what a guest saved on this device into the signed-in account: health records and the
// child meal planner (Sprint 2). Each item leaves the device only after the account has saved it,
// so an interrupted move can be retried without losing or duplicating anything.
// Child profiles go first; growth entries and the meal plan are re-pointed at the saved child
// before the device copy of that child is removed.
export async function moveDeviceRecordsToAccount(
  key: CryptoKey,
  save: SaveRecord,
  owner = GUEST_OWNER,
  saveNutrition?: SaveNutrition,
): Promise<MoveResult> {
  let records = 0;
  const children = (await readDeviceRecords(owner, key)).filter((r) => r.kind === "child");
  for (const child of children) {
    const saved = await save(toInput(child));
    const nutrition = await readDeviceNutrition<SavedNutrition>(owner, key);
    if (nutrition?.profile?.child_record_id === child.id)
      await writeDeviceNutrition(owner, key, {
        ...nutrition,
        profile: { ...nutrition.profile, child_record_id: saved.id },
      });
    await mutateDeviceRecords(owner, key, (rows) =>
      rows
        .filter((r) => r.id !== child.id)
        .map((r) =>
          r.details["child_id"] === child.id
            ? { ...r, details: { ...r.details, child_id: saved.id } }
            : r,
        ),
    );
    records += 1;
  }
  const rest = (await readDeviceRecords(owner, key)).filter((r) => r.kind !== "child");
  for (const row of rest) {
    await save(toInput(row));
    await mutateDeviceRecords(owner, key, (rows) => rows.filter((r) => r.id !== row.id));
    records += 1;
  }

  let nutrition = 0;
  const plan = await readDeviceNutrition<SavedNutrition>(owner, key);
  if (plan?.profile && saveNutrition) {
    // The server recomputes the week from the intake, so only the intake travels.
    await saveNutrition({
      profile_id: null,
      child_record_id: plan.profile.child_record_id,
      language: plan.timetable?.language ?? "en",
      week_start: plan.timetable?.week_start ?? weekStart(),
      intake: nutritionIntakeSchema.parse(plan.profile),
    });
    await clearDeviceNutrition(owner);
    nutrition = 1;
  }
  return { records, nutrition };
}

function toInput(row: DeviceRecord) {
  return recordSchema.parse({
    kind: row.kind,
    record_date: row.record_date,
    title: row.title,
    details: row.details,
  });
}
