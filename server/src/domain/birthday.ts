import type { IstDay } from '../utils/istDate';
import { normalize } from './matching';

// Birthdays: reading "15/8", "15 August" or "१५ ऑगस्ट १९५२" (typed or spoken), and deciding
// whose birthday a day is. Only the day and month are kept; the year is not needed.

export interface Birthday {
  day: number;
  month: number;
}

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

// Month names in English, Marathi and Hindi (after normalize(): no nukta, lowercase).
const MONTHS: string[][] = [
  ['january', 'jan', 'जानेवारी', 'जनवरी'],
  ['february', 'feb', 'फेब्रुवारी', 'फेब्रुअरी', 'फरवरी'],
  ['march', 'mar', 'मार्च'],
  ['april', 'apr', 'एप्रिल', 'अप्रैल', 'अप्रेल'],
  ['may', 'मे', 'मई'],
  ['june', 'jun', 'जून'],
  ['july', 'jul', 'जुलै', 'जुलाई'],
  ['august', 'aug', 'ऑगस्ट', 'ओगस्ट', 'अगस्त'],
  ['september', 'sep', 'sept', 'सप्टेंबर', 'सप्टेम्बर', 'सितंबर', 'सितम्बर'],
  ['october', 'oct', 'ऑक्टोबर', 'अक्टूबर', 'अक्तूबर'],
  ['november', 'nov', 'नोव्हेंबर', 'नवंबर', 'नवम्बर'],
  ['december', 'dec', 'डिसेंबर', 'दिसंबर', 'दिसम्बर'],
];
const MONTH_OF = new Map(
  MONTHS.flatMap((names, i) => names.map((name) => [normalize(name), i + 1] as const)),
);

const DEVANAGARI_DIGITS = /[०-९]/g;
export const toAsciiDigits = (text: string) =>
  text.replace(DEVANAGARI_DIGITS, (d) => String(d.charCodeAt(0) - 0x0966));

const valid = (day: number, month: number): Birthday | null =>
  month >= 1 && month <= 12 && day >= 1 && day <= DAYS_IN_MONTH[month - 1] ? { day, month } : null;

const isYear = (word?: string) => word === undefined || /^\d{2}(\d{2})?$/.test(word);
const isDay = (word: string) => /^\d{1,2}$/.test(word);
// "15th" → "15"
const dayOf = (word: string) => word.replace(/^(\d{1,2})(st|nd|rd|th)$/, '$1');

/** The day and month in a reply, or null if it is not a date. */
export function parseBirthday(text: string): Birthday | null {
  // normalize() turns "15/8/1952" into "15 8 1952" and drops other punctuation.
  const words = normalize(toAsciiDigits(text)).split(' ').filter(Boolean);
  if (words.length < 2 || words.length > 3 || !isYear(words[2])) return null;

  const [first, second] = [dayOf(words[0]), dayOf(words[1])];
  // 15 8 (day first, as written in India)
  if (isDay(first) && isDay(second)) return valid(Number(first), Number(second));
  // 15 August
  if (isDay(first) && MONTH_OF.has(second)) return valid(Number(first), MONTH_OF.get(second)!);
  // August 15
  if (MONTH_OF.has(first) && isDay(second)) return valid(Number(second), MONTH_OF.get(first)!);
  return null;
}

export const isLeapYear = (year: number) =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

/** True when `day` is this birthday. A 29 February birthday is kept on 28 February in
 *  other years. */
export function isBirthdayOn(birthday: Birthday, day: IstDay): boolean {
  if (birthday.month === 2 && birthday.day === 29 && !isLeapYear(day.year)) {
    return day.month === 2 && day.day === 28;
  }
  return birthday.month === day.month && birthday.day === day.day;
}
