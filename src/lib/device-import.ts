import { recordSchema } from "./app-model";
import { mutateDeviceRecords, readDeviceRecords, type DeviceRecord } from "./device-vault";

export const GUEST_OWNER = "guest";

type SaveRecord = (input: ReturnType<typeof recordSchema.parse>) => Promise<{ id: string }>;

// Moves records saved on this device as a guest into the signed-in account.
// Each record is removed from the device only after the account has saved it,
// so an interrupted move can be retried without losing or duplicating anything.
// Child profiles go first; growth entries are re-pointed at the saved child.
export async function moveDeviceRecordsToAccount(
  key: CryptoKey,
  save: SaveRecord,
  owner = GUEST_OWNER,
) {
  let moved = 0;
  const children = (await readDeviceRecords(owner, key)).filter((r) => r.kind === "child");
  for (const child of children) {
    const saved = await save(toInput(child));
    await mutateDeviceRecords(owner, key, (rows) =>
      rows
        .filter((r) => r.id !== child.id)
        .map((r) =>
          r.details["child_id"] === child.id
            ? { ...r, details: { ...r.details, child_id: saved.id } }
            : r,
        ),
    );
    moved += 1;
  }
  const rest = (await readDeviceRecords(owner, key)).filter((r) => r.kind !== "child");
  for (const row of rest) {
    await save(toInput(row));
    await mutateDeviceRecords(owner, key, (rows) => rows.filter((r) => r.id !== row.id));
    moved += 1;
  }
  return moved;
}

function toInput(row: DeviceRecord) {
  return recordSchema.parse({
    kind: row.kind,
    record_date: row.record_date,
    title: row.title,
    details: row.details,
  });
}
