import type { Mood } from '../models/MoodNote';

// Family Pulse: one colour for how an elder's day went, from what they did with Mehfil.
// A gentle hint for the family, never a diagnosis.
//   🔴 needs attention: a worry was mentioned, or no message for 2 days
//   🟡 something missed: no message today, or seemed low
//   🟢 all good

export type PulseStatus = 'green' | 'yellow' | 'red';
export type PulseReason = 'ok' | 'quiet' | 'low' | 'concern' | 'silent';

export interface DayActivity {
  /** Chat messages in the last 24 hours. */
  chats: number;
  /** Games finished in the last 24 hours, and the points from them. */
  games: number;
  points: number;
  moods: Mood[];
  /** Worries noted (health, safety, a scam, deep loneliness). */
  concerns: number;
  /** Short notes for the family, e.g. "mentioned knee pain". */
  notes: string[];
  /** Medicine reminders in the last 24 hours, and how many were marked taken. */
  doses?: { total: number; taken: number };
  /** Km walked and whether yoga was done, in the last 24 hours. */
  exercise?: { km: number; yoga: boolean };
  /** When the elder last wrote to us (any time). */
  lastInboundAt?: Date | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function pulseStatus(
  day: DayActivity,
  now = Date.now(),
): { status: PulseStatus; reason: PulseReason } {
  const silentFor = day.lastInboundAt ? now - day.lastInboundAt.getTime() : Infinity;
  if (day.concerns > 0) return { status: 'red', reason: 'concern' };
  if (silentFor >= 2 * DAY_MS) return { status: 'red', reason: 'silent' };
  if (silentFor >= DAY_MS) return { status: 'yellow', reason: 'quiet' };
  if (day.moods.includes('low')) return { status: 'yellow', reason: 'low' };
  return { status: 'green', reason: 'ok' };
}

/** One word for the day's mood: low if it was ever low, else good if ever good. */
export function overallMood(moods: Mood[]): Mood | null {
  if (moods.includes('low')) return 'low';
  if (moods.includes('good')) return 'good';
  return moods.length ? 'okay' : null;
}
