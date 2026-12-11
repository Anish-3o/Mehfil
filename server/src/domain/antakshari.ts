import { romanize } from '../utils/phonetic';
import { normalize } from './matching';

// Antakshari rule: the next song starts with the last letter of the previous one.
// "लग जा गले" ends in ल, so "लिखे जो ख़त तुझे" (or "Likhe jo khat tujhe") may follow.
//
// Letters are compared by sound, the same way in Devanagari and in English letters:
// aspirated and plain letters count as one (क = ख, ज = झ, स = श), vowels at the start
// count as "a" (अ, आ, ए, ऐ…), and the nasal dot (ं) is ignored.

/** A word's sound skeleton: "गले" → "gl", "aaja" → "aj", "है" → "h". */
export function soundKey(word: string): string {
  const roman = romanize(word.toLowerCase().replace(/[ंँ]/g, ''))
    .replace(/ph/g, 'f')
    .replace(/w/g, 'v')
    .replace(/z/g, 'j')
    .replace(/q/g, 'k')
    .replace(/[^a-z]/g, '')
    .replace(/([kgcjtdpbs])h+/g, '$1'); // kh → k, chh → c, sh → s; a lone h stays
  const startsWithVowel = /^[aeiou]/.test(roman);
  const consonants = roman.replace(/[aeiou]/g, '').replace(/(.)\1+/g, '$1');
  return (startsWithVowel ? 'a' : '') + consonants;
}

const words = (text: string) =>
  normalize(text)
    .split(' ')
    .filter((w) => soundKey(w));

/** The sound a song starts with ("l" for "लग जा गले"), or '' if it has no letters. */
export function firstSound(text: string): string {
  const first = words(text)[0];
  return first ? soundKey(first)[0] : '';
}

/** The sound a song ends with ("l" for "लग जा गले"), or '' if it has no letters. */
export function lastSound(text: string): string {
  const last = words(text).at(-1);
  return last ? soundKey(last).at(-1)! : '';
}

const DEVANAGARI_CONSONANT = /[क-ह]/;

/** The last letter as people would say it: "ल" for "लग जा गले", "L" for "Lag ja gale". */
export function lastLetterToShow(text: string): string {
  const last = words(text).at(-1);
  if (!last) return '';
  if (/[ऀ-ॿ]/.test(last)) {
    const chars = Array.from(last);
    const consonant = [...chars].reverse().find((ch) => DEVANAGARI_CONSONANT.test(ch));
    return consonant ?? chars[0]; // a word with no consonant ("आ") shows its vowel
  }
  const sound = soundKey(last).at(-1)!;
  return sound.toUpperCase();
}

/** Enough words to be a song line, not just "हो" or "ok". */
export function looksLikeSong(text: string): boolean {
  return words(text).length >= 2;
}
