// Calendar days in India (IST, UTC+5:30, no daylight saving). Scheduled jobs run on UTC
// clocks, but "today", birthdays and the riddle of the day follow the Indian calendar.

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface IstDay {
  year: number;
  month: number; // 1–12
  day: number; // 1–31
  /** "2026-12-12": the same for the whole day, used to avoid sending something twice. */
  key: string;
  /** Days since 1 January 1970 (IST): the same all day, one more each day. */
  index: number;
  /** 0 = Sunday … 6 = Saturday. */
  weekday: number;
}

export function istDay(now = Date.now()): IstDay {
  const shifted = now + IST_OFFSET_MS;
  const date = new Date(shifted);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    year,
    month,
    day,
    key: `${year}-${pad(month)}-${pad(day)}`,
    index: Math.floor(shifted / DAY_MS),
    weekday: date.getUTCDay(),
  };
}

/** The IST day `days` after the one containing `now` (negative for days before). */
export const istDayAfter = (now: number, days: number): IstDay => istDay(now + days * DAY_MS);
