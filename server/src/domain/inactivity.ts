// Escalation when an elder goes quiet. The evening Family Pulse already turns 🔴 after two
// silent days; these alerts go further, and stop once the family has been told twice.
//   level 1: no message for 3 days   → alert the family: please call
//   level 2: no message for 7 days   → a stronger alert, once
// Each level is sent once. Writing to Mehfil again resets the level to 0.

const DAY_MS = 24 * 60 * 60 * 1000;

export const INACTIVITY_LEVELS = [
  { level: 1, days: 3 },
  { level: 2, days: 7 },
] as const;
export type InactivityLevel = 0 | 1 | 2;

/** How serious the silence is, from the last time the elder wrote to us. */
export function inactivityLevel(
  lastInboundAt: Date | null | undefined,
  now = Date.now(),
): InactivityLevel {
  if (!lastInboundAt) return 0; // never wrote: nothing to compare with
  const silentDays = (now - lastInboundAt.getTime()) / DAY_MS;
  let level: InactivityLevel = 0;
  for (const step of INACTIVITY_LEVELS) if (silentDays >= step.days) level = step.level;
  return level;
}

/** Whole days of silence, for the alert text. */
export const silentDays = (lastInboundAt: Date, now = Date.now()): number =>
  Math.floor((now - lastInboundAt.getTime()) / DAY_MS);
