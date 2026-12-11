import { phoneticKey } from '../utils/phonetic';

// Checks game answers without calling the AI: fast, free and explainable.
// Answers arrive typed or as voice transcripts ("उत्तर आहे गोगलगाय."), in Devanagari or
// romanised, with small spelling differences ("वाकडं" / "वाकडे", "आँगन" / "आंगन").
//
// Three checks, from strict to loose:
//   1. the answer appears inside what was said (after cleaning up punctuation and spaces)
//   2. a near match: at most 1 wrong letter in 5 (for answers of 4+ letters)
//   3. the same consonant "skeleton" across scripts: "gogalgay" and "गोगलगाय" → "glgy"

/** Lowercase, no punctuation or emoji, Devanagari variants unified, single spaces. */
export function normalize(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/़/g, '') // nukta: ड़ → ड
    .replace(/ँ/g, 'ं') // chandrabindu → anusvara: आँगन → आंगन
    .replace(/[\u200B-\u200D\uFEFF]/g, '') // invisible joiners
    .replace(/[\p{P}\p{S}]/gu, ' ') // punctuation (incl. । ॥), symbols and emoji
    .replace(/\s+/g, ' ')
    .trim();
}

const compact = (text: string): string => normalize(text).replace(/ /g, '');

/** Number of single-letter edits to turn a into b. */
export function levenshtein(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return prev[b.length];
}

/** True when some stretch of `text` is within `maxEdits` of `target`. */
function nearlyContains(text: string, target: string, maxEdits: number): boolean {
  for (let len = target.length - maxEdits; len <= target.length + maxEdits; len++) {
    if (len <= 0) continue;
    for (let start = 0; start + len <= text.length; start++) {
      if (levenshtein(text.slice(start, start + len), target) <= maxEdits) return true;
    }
  }
  return false;
}

export function matchesAnswer(said: string, answers: string[]): boolean {
  const saidCompact = compact(said);
  if (!saidCompact) return false;
  const saidKey = phoneticKey(saidCompact);

  return answers.some((answer) => {
    const want = compact(answer);
    if (!want) return false;
    if (saidCompact.includes(want)) return true;
    if (want.length >= 4) {
      const maxEdits = Math.max(1, Math.floor(want.length / 5));
      if (nearlyContains(saidCompact, want, maxEdits)) return true;
    }
    // Short skeletons ("mt" for माती) would match too much by accident, so need 3+ letters.
    const wantKey = phoneticKey(want);
    return wantKey.length >= 3 && saidKey.includes(wantKey);
  });
}

const GIVE_UP = [
  'माहितनाही',
  'माहीतनाही',
  'माहितीनाही',
  'पतानहीं',
  'नहींपता',
  'मालूमनहीं',
  'dontknow',
  'idontknow',
  'pass',
];

/** "I don't know" in Marathi, Hindi or English: reveal the answer instead of a second try. */
export function isGiveUp(said: string): boolean {
  const text = compact(said);
  return GIVE_UP.some((phrase) => text.includes(phrase));
}

/** The first letter of an answer, as a hint. Keeps Devanagari letters whole (कि, not क). */
export function firstLetter(answer: string): string {
  const segmenter = new Intl.Segmenter('mr', { granularity: 'grapheme' });
  const first = segmenter.segment(answer.trim())[Symbol.iterator]().next();
  return first.done ? '' : first.value.segment;
}
