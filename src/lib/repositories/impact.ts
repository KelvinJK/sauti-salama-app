import type { ImpactEvent } from "../impact";
import type { Db } from "./db";

/** Anonymous impact counters. Written with the service-role client on the server; read by admins. */
export const impactRepo = {
  async record(adminDb: Db, event: ImpactEvent) {
    const { error } = await adminDb.from("impact_events").insert({
      event_type: event.event_type,
      topic: event.topic ?? null,
      region: event.region ?? null,
      language: event.language,
    });
    if (error) throw error;
  },
  /** Counts grouped by day, event, topic, region and language. Returns nothing for non-admins. */
  async summary(db: Db, from: string, to: string) {
    const { data, error } = await db.rpc("impact_summary", { from_date: from, to_date: to });
    if (error) throw error;
    return data ?? [];
  },
};
