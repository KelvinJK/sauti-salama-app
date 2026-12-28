import { impactEventSchema, trackingDeclined, type ImpactEvent } from "./impact";
import { recordImpact } from "./impact.functions";

/**
 * Counts one anonymous event, fire-and-forget. Skipped on the server, when offline, and when the
 * browser sends Global Privacy Control or Do Not Track. Never throws and never waits.
 */
export function trackImpact(event: ImpactEvent): void {
  if (typeof window === "undefined" || typeof navigator === "undefined") return;
  if (navigator.onLine === false) return;
  if (trackingDeclined(navigator as Navigator & { globalPrivacyControl?: boolean })) return;
  const parsed = impactEventSchema.safeParse(event);
  if (!parsed.success) return;
  void recordImpact({ data: parsed.data }).catch(() => undefined);
}

export { asTopic, assistantTopic } from "./impact";
