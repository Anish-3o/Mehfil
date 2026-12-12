import { WARI_KM, WARI_STOPS } from '../culture/wari';
import { normalize } from './matching';
import { toAsciiDigits } from './birthday';

// Virtual Wari: turning "30 मिनिटे", "2 km" or "3000 पावलं" into kilometres, and where the
// family is on the road from Alandi to Pandharpur. Pure logic.

/** An elder walks about 4 km in an hour. */
export const KM_PER_MINUTE = 4 / 60;
/** An elder's step is about 65 cm. */
export const KM_PER_STEP = 0.00065;
/** One message counts at most this much (a typo like "300 km" must not finish the Wari). */
export const MAX_WALK_KM = 15;
export const MAX_WALK_MINUTES = 240;

export interface Walk {
  km: number;
  minutes?: number;
}

const round = (km: number) => Math.round(km * 100) / 100;
export const kmForMinutes = (minutes: number) => round(minutes * KM_PER_MINUTE);

const NUMBER = String.raw`(\d+(?:\.\d+)?)`;
const KM = new RegExp(`${NUMBER}\\s*(km|kms|किमी|कि मी|किलोमीटर|kilometers?|kilometres?)`);
const STEPS = new RegExp(`${NUMBER}\\s*(steps?|पावलं|पावले|पाऊल|पावल|कदम)`);
const HOURS = new RegExp(`${NUMBER}\\s*(hours?|hrs?|hr|तास|घंटे|घंटा)`);
const MINUTES = new RegExp(`${NUMBER}\\s*(min|mins|minutes?|मिनिटे|मिनिटं|मिनिट|मिनट)`);
const HALF_HOUR = /(अर्धा तास|आधा घंटा|half an hour|half hour)/;
const ONE_HOUR = /(एक तास|एक घंटा|an hour|one hour)/;

/** The walk in a message, or null if it says no amount we understand. */
export function parseWalk(text: string): Walk | null {
  // normalize() turns "2.5" into "2 5", so the decimal point is hidden from it first.
  const clean = normalize(toAsciiDigits(text).replace(/(\d)\.(\d)/g, '$1qdotq$2')).replace(
    /(\d)qdotq(\d)/g,
    '$1.$2',
  );
  let minutes = 0;
  let km: number | null = null;

  const km_ = KM.exec(clean);
  const steps = STEPS.exec(clean);
  const hours = HOURS.exec(clean);
  const mins = MINUTES.exec(clean);
  if (km_) km = Number(km_[1]);
  else if (steps) km = Number(steps[1]) * KM_PER_STEP;
  if (hours) minutes += Number(hours[1]) * 60;
  if (mins) minutes += Number(mins[1]);
  if (!hours && !mins && HALF_HOUR.test(clean)) minutes = 30;
  if (!hours && !mins && minutes === 0 && ONE_HOUR.test(clean)) minutes = 60;

  if (km === null && minutes === 0) {
    // A bare number: minutes if small ("30"), steps if large ("3000").
    const bare = /^(\d+)$/.exec(clean);
    if (!bare) return null;
    const n = Number(bare[1]);
    if (n >= 500) km = n * KM_PER_STEP;
    else minutes = n;
  }
  minutes = Math.min(minutes, MAX_WALK_MINUTES);
  const total = Math.min(km ?? kmForMinutes(minutes), MAX_WALK_KM);
  if (!(total > 0)) return null;
  return minutes > 0 ? { km: round(total), minutes } : { km: round(total) };
}

export interface WariPosition {
  /** Completed Waris (reached Pandharpur). */
  laps: number;
  /** Km from Alandi on the current Wari. */
  km: number;
  /** Index in WARI_STOPS of the last stop reached. */
  reached: number;
  /** The next stop, and how far it is (none just after finishing: the next Wari starts). */
  next: number;
  kmToNext: number;
}

export function wariPosition(totalKm: number): WariPosition {
  const laps = Math.floor(totalKm / WARI_KM);
  const km = round(totalKm - laps * WARI_KM);
  let reached = 0;
  for (let i = 0; i < WARI_STOPS.length; i++) if (WARI_STOPS[i].km <= km) reached = i;
  const next = Math.min(reached + 1, WARI_STOPS.length - 1);
  return { laps, km, reached, next, kmToNext: round(Math.max(0, WARI_STOPS[next].km - km)) };
}

/** Stops passed when the family total went from `before` to `after` km (in order). */
export function stopsCrossed(before: number, after: number): { stop: number; lap: number }[] {
  const out: { stop: number; lap: number }[] = [];
  for (let lap = Math.floor(before / WARI_KM); lap * WARI_KM <= after; lap++) {
    WARI_STOPS.forEach((s, stop) => {
      if (stop === 0) return; // Alandi is the start, not a stop to reach
      const at = lap * WARI_KM + s.km;
      if (at > before && at <= after) out.push({ stop, lap });
    });
  }
  return out;
}

/** "🚩▓▓▓░░░░░░░🛕" style bar, 10 steps long. */
export function progressBar(km: number): string {
  const filled = Math.min(10, Math.floor((km / WARI_KM) * 10));
  return `🚩${'▓'.repeat(filled)}${'░'.repeat(10 - filled)}🛕`;
}
