import type { IstDay } from '../utils/istDate';
import { isLeapYear, parseBirthday, toAsciiDigits, type Birthday } from './birthday';
import { normalize } from './matching';

// Days in the future, for time capsules. Days are IST day keys ("2031-08-15"), which sort
// in date order as plain strings.

const MAX_YEARS_AHEAD = 50;

const pad = (n: number) => String(n).padStart(2, '0');
export const dayKey = (year: number, month: number, day: number) =>
  `${year}-${pad(month)}-${pad(day)}`;

/** The same day and month in `year`; 29 February becomes 28 February in other years. */
function onYear(b: Birthday, year: number): string {
  const day = b.month === 2 && b.day === 29 && !isLeapYear(year) ? 28 : b.day;
  return dayKey(year, b.month, day);
}

/** Today's date `years` years from now. */
export const yearsAfter = (today: IstDay, years: number) =>
  onYear({ day: today.day, month: today.month }, today.year + years);

/** The next birthday after today (today's birthday counts as next year's). */
export function nextBirthday(b: Birthday, today: IstDay): string {
  const thisYear = onYear(b, today.year);
  return thisYear > today.key ? thisYear : onYear(b, today.year + 1);
}

/**
 * A full date in the future ("15/8/2031", "15 ऑगस्ट 2031"; a 2-digit year means 20xx), or
 * null if it has no year, is not a real date, is not after today, or is over 50 years away.
 */
export function parseFutureDate(text: string, today: IstDay): string | null {
  const words = normalize(toAsciiDigits(text)).split(' ').filter(Boolean);
  if (words.length !== 3 || !/^\d{2}(\d{2})?$/.test(words[2])) return null;
  const dayMonth = parseBirthday(text);
  if (!dayMonth) return null;
  const year = words[2].length === 2 ? 2000 + Number(words[2]) : Number(words[2]);
  // 29 February only in leap years.
  if (dayMonth.month === 2 && dayMonth.day === 29 && !isLeapYear(year)) return null;
  const key = dayKey(year, dayMonth.month, dayMonth.day);
  if (key <= today.key || year > today.year + MAX_YEARS_AHEAD) return null;
  return key;
}
