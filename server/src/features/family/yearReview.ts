import type { Types } from 'mongoose';
import { languageOf, notify, tally, type NotifyResult } from '../../bot/notify';
import type { Reply } from '../../bot/reply';
import { WARI_KM } from '../../culture/wari';
import { t, type Language } from '../../i18n/messages';
import { Exercise } from '../../models/Exercise';
import { GameResult } from '../../models/GameResult';
import { Keepsake } from '../../models/Keepsake';
import { RadioShow } from '../../models/RadioShow';
import { Story } from '../../models/Story';
import { Ukhana } from '../../models/Ukhana';
import { User, type UserDoc } from '../../models/User';
import { istDay } from '../../utils/istDate';

// Year in Review (Stage 7): the family's year on Mehfil in one warm message: games and the
// top scorer, the best ukhana, the most-loved recording, memories shared, Mehfil Radio, the
// Virtual Wari and yoga. "वर्ष" shows it any time (this year so far; in early January, the
// year just gone), and on 31 December everyone gets it. Health details are left out.

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

/** The year to review: the current one, except in the first half of January. */
export function reviewYear(now = Date.now()): number {
  const day = istDay(now);
  return day.month === 1 && day.day <= 15 ? day.year - 1 : day.year;
}

export interface YearStats {
  year: number;
  games: number;
  points: number;
  top: { name: string; points: number } | null;
  ukhane: number;
  bestUkhana: { name: string; text: string; stars: number } | null;
  keepsakes: number;
  loved: { name: string; title: string; hearts: number } | null;
  memories: number;
  radioShows: number;
  wariKm: number;
  yoga: number;
}

/** What the family (or one person without a family) did in `year` (IST). */
export async function yearStats(user: UserDoc, year: number): Promise<YearStats> {
  const createdAt = {
    $gte: new Date(Date.UTC(year, 0, 1) - IST_OFFSET_MS),
    $lt: new Date(Date.UTC(year + 1, 0, 1) - IST_OFFSET_MS),
  };
  const people = user.familyId ? await User.find({ familyId: user.familyId }) : [user];
  const ids = people.map((p) => p.waId);
  const name = new Map(people.map((p) => [p.waId, p.name ?? '']));
  // Family-wide records; a person without a family has none of these.
  const family: { familyId: Types.ObjectId | null } = { familyId: user.familyId ?? null };
  const familyCount = <T>(query: () => Promise<T>, none: T) =>
    user.familyId ? query() : Promise.resolve(none);

  const [byPerson, ukhane, keepsakes, memories, radioShows, walks, yoga] = await Promise.all([
    GameResult.aggregate<{ _id: string; games: number; points: number }>([
      { $match: { waId: { $in: ids }, createdAt } },
      { $group: { _id: '$waId', games: { $sum: 1 }, points: { $sum: '$points' } } },
      { $sort: { points: -1 } },
    ]),
    familyCount(() => Ukhana.find({ ...family, createdAt }).lean(), []),
    familyCount(() => Keepsake.find({ ...family, createdAt, kind: { $ne: 'advice' } }).lean(), []),
    familyCount(() => Story.countDocuments({ ...family, createdAt }), 0),
    familyCount(() => RadioShow.countDocuments({ ...family, createdAt, status: 'ready' }), 0),
    Exercise.find({ waId: { $in: ids }, kind: 'walk', createdAt }).lean(),
    Exercise.countDocuments({ waId: { $in: ids }, kind: 'yoga', createdAt }),
  ]);

  const stars = (u: { votes?: { stars: number }[] }) =>
    (u.votes ?? []).reduce((sum, v) => sum + v.stars, 0);
  const best = [...ukhane].sort((a, b) => stars(b) - stars(a) || b.score - a.score)[0];
  const loved = [...keepsakes].sort((a, b) => (b.hearts?.length ?? 0) - (a.hearts?.length ?? 0))[0];
  const top = byPerson[0];

  return {
    year,
    games: byPerson.reduce((sum, p) => sum + p.games, 0),
    points: byPerson.reduce((sum, p) => sum + p.points, 0),
    top: top && top.points > 0 ? { name: name.get(top._id) ?? '', points: top.points } : null,
    ukhane: ukhane.length,
    bestUkhana:
      best && stars(best) > 0
        ? { name: name.get(best.waId) ?? '', text: best.text, stars: stars(best) }
        : null,
    keepsakes: keepsakes.length,
    loved:
      loved && (loved.hearts?.length ?? 0) > 0
        ? { name: name.get(loved.waId) ?? '', title: loved.title, hearts: loved.hearts.length }
        : null,
    memories,
    radioShows,
    wariKm: Math.round(walks.reduce((sum, w) => sum + (w.km ?? 0), 0)),
    yoga,
  };
}

/** True when there is nothing to celebrate yet. */
const isEmpty = (s: YearStats) =>
  !s.games && !s.ukhane && !s.keepsakes && !s.memories && !s.radioShows && !s.wariKm && !s.yoga;

export function yearCard(s: YearStats, language: Language): Reply {
  const buttons = [
    { id: 'cmd:treasure', title: t(language, 'btnTreasure') },
    { id: 'cmd:message', title: t(language, 'btnYearWish') },
  ];
  if (isEmpty(s)) return { text: t(language, 'yearEmpty', { year: s.year }), buttons };

  const lines = [t(language, 'yearTitle', { year: s.year }), ''];
  if (s.games) {
    lines.push(t(language, 'yearGames', { games: s.games, points: s.points }));
    if (s.top) lines.push(t(language, 'yearTop', { name: s.top.name, points: s.top.points }));
  }
  if (s.ukhane) {
    lines.push(t(language, 'yearUkhane', { count: s.ukhane }));
    if (s.bestUkhana) {
      const { name, text, stars } = s.bestUkhana;
      lines.push(t(language, 'yearBestUkhana', { name, stars, text: text.slice(0, 200) }));
    }
  }
  if (s.keepsakes) {
    lines.push(t(language, 'yearTreasure', { count: s.keepsakes }));
    if (s.loved) lines.push(t(language, 'yearLoved', s.loved));
  }
  if (s.memories) lines.push(t(language, 'yearMemories', { count: s.memories }));
  if (s.radioShows) lines.push(t(language, 'yearRadio', { count: s.radioShows }));
  if (s.wariKm) {
    const laps = Math.floor(s.wariKm / WARI_KM);
    lines.push(t(language, 'yearWari', { km: s.wariKm }));
    if (laps > 0) lines.push(t(language, 'yearWariLaps', { laps }));
  }
  if (s.yoga) lines.push(t(language, 'yearYoga', { count: s.yoga }));
  lines.push('', t(language, 'yearClosing'));
  return { text: lines.join('\n'), buttons };
}

/** "वर्ष": the family's year so far. */
export async function yearCommand(user: UserDoc, language: Language): Promise<Reply[]> {
  return [yearCard(await yearStats(user, reviewYear()), language)];
}

/** Part of the morning job: on 31 December, everyone gets their family's year, once. */
export async function runYearReview(now = Date.now()) {
  const day = istDay(now);
  if (day.month !== 12 || day.day !== 31) return { people: 0 };
  const people = await User.find({ step: 'done', yearReviewFor: { $ne: day.year } });
  // One summary per family, shared by everyone in it.
  const byFamily = new Map<string, YearStats>();
  const results: NotifyResult[] = [];
  for (const person of people) {
    const key = person.familyId ? String(person.familyId) : person.waId;
    if (!byFamily.has(key)) byFamily.set(key, await yearStats(person, day.year));
    const lang = languageOf(person);
    results.push(
      await notify(person, [yearCard(byFamily.get(key)!, lang)], {
        name: 'mehfil_update',
        summary: t(lang, 'yearSummary', { year: day.year }),
      }),
    );
    person.yearReviewFor = day.year;
    await person.save();
  }
  return { people: people.length, families: byFamily.size, ...tally(results) };
}
