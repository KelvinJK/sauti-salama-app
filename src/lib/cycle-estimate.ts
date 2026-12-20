// Estimates the next period start from the person's own logged bleeding days only.
// A period start is a logged bleeding day with no logged bleeding the day before.
// Needs at least two starts; uses the average of the last (up to) six observed cycle
// lengths and ignores implausible gaps. This is an estimate, never a prediction of
// ovulation or fertility, and the UI must say so.
const DAY = 86_400_000;
const toDay = (iso: string) => Math.round(Date.parse(`${iso}T00:00:00Z`) / DAY);
const toIso = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);

export type CycleEstimate = {
  daysUntil: number;
  cycleLength: number;
  cyclesUsed: number;
  /** ISO date of the estimated first day. */
  nextStart: string;
  /** Typical number of bleeding days, from the person's own logs (1–10). */
  periodLength: number;
} | null;

export function estimateNextPeriod(bleedingDates: string[], today: string): CycleEstimate {
  const days = [...new Set(bleedingDates.map(toDay).filter(Number.isFinite))].sort((a, b) => a - b);
  const starts = days.filter((d, i) => i === 0 || days[i - 1] !== d - 1);
  const lengths = starts
    .slice(1)
    .map((s, i) => s - starts[i]!)
    .filter((n) => n >= 15 && n <= 60)
    .slice(-6);
  if (lengths.length === 0) return null;
  const cycleLength = Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length);
  const runs = starts
    .map((s) => {
      let n = 1;
      while (days.includes(s + n)) n++;
      return n;
    })
    .slice(-6);
  const periodLength = Math.min(
    10,
    Math.max(1, Math.round(runs.reduce((a, b) => a + b, 0) / runs.length)),
  );
  const now = toDay(today);
  let next = starts[starts.length - 1]! + cycleLength;
  while (next < now) next += cycleLength;
  return {
    daysUntil: next - now,
    cycleLength,
    cyclesUsed: lengths.length,
    nextStart: toIso(next),
    periodLength,
  };
}

/** ISO dates covered by an estimate, for shading the calendar. */
export function estimatedDays(est: CycleEstimate): string[] {
  if (!est) return [];
  const start = toDay(est.nextStart);
  return Array.from({ length: est.periodLength }, (_, i) => toIso(start + i));
}
