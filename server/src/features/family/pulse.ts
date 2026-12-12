import type { Reply } from '../../bot/reply';
import { languageOf, notify, tally, type NotifyResult } from '../../bot/notify';
import { overallMood, pulseStatus, type DayActivity, type PulseReason } from '../../domain/pulse';
import { t, type Language, type MessageKey } from '../../i18n/messages';
import { ChatTurn } from '../../models/ChatTurn';
import { GameResult } from '../../models/GameResult';
import { MoodNote, type Mood } from '../../models/MoodNote';
import { User, type UserDoc } from '../../models/User';
import { allowedFamily, familiesWithPlan } from '../billing/access';
import { doseCounts } from '../care/reminders';
import { exerciseToday } from '../care/wari';
import { familyMembers } from './members';

// Family Pulse: every evening, each family member gets a short card about each elder:
// 🟢🟡🔴, how much they chatted and played, their mood, any worry they mentioned, and how
// many medicine reminders they marked taken, their walk and yoga.
// Chat content itself is never shared, only the mood and short notes (see the consent text).

const DAY_MS = 24 * 60 * 60 * 1000;
// A second run of the job on the same evening (a retry) must not send the card twice.
const MIN_GAP_MS = 12 * 60 * 60 * 1000;

const STATUS_ICON = { green: '🟢', yellow: '🟡', red: '🔴' } as const;
const REASON_KEY: Record<PulseReason, MessageKey> = {
  ok: 'pulseOk',
  quiet: 'pulseQuiet',
  low: 'pulseLow',
  concern: 'pulseConcern',
  silent: 'pulseSilent',
};
const MOOD_KEY: Record<Mood, MessageKey> = { good: 'moodGood', okay: 'moodOkay', low: 'moodLow' };

export async function dayActivity(elder: UserDoc, now = Date.now()): Promise<DayActivity> {
  const since = new Date(now - DAY_MS);
  const [chats, games, moods, doses, exercise] = await Promise.all([
    ChatTurn.countDocuments({ waId: elder.waId, role: 'user', createdAt: { $gte: since } }),
    GameResult.find({ waId: elder.waId, createdAt: { $gte: since } }).lean(),
    MoodNote.find({ waId: elder.waId, createdAt: { $gte: since } }).lean(),
    doseCounts(elder.waId, now),
    exerciseToday(elder.waId, now),
  ]);
  return {
    chats,
    games: games.length,
    points: games.reduce((sum, g) => sum + (g.points ?? 0), 0),
    moods: moods.map((m) => m.mood as Mood),
    concerns: moods.filter((m) => m.concern).length,
    notes: [...new Set(moods.map((m) => m.note).filter((n): n is string => Boolean(n)))],
    lastInboundAt: elder.lastInboundAt,
    doses,
    exercise,
  };
}

/** The status line, e.g. "🟢 सगळं छान". */
function statusLine(day: DayActivity, language: Language, now: number): string {
  const { status, reason } = pulseStatus(day, now);
  return `${STATUS_ICON[status]} ${t(language, REASON_KEY[reason])}`;
}

export function pulseCard(
  elder: UserDoc,
  day: DayActivity,
  language: Language,
  now = Date.now(),
): Reply {
  const mood = overallMood(day.moods);
  const lines = [
    t(language, 'pulseTitle', { elder: elder.name ?? '' }),
    statusLine(day, language, now),
    t(language, 'pulseActivity', { chats: day.chats, games: day.games, points: day.points }),
    ...(mood ? [t(language, 'pulseMood', { mood: t(language, MOOD_KEY[mood]) })] : []),
    ...(day.notes.length
      ? [t(language, 'pulseNotes', { notes: day.notes.slice(0, 3).join('; ') })]
      : []),
    ...(day.doses?.total ? [t(language, 'pulseMedicines', day.doses)] : []),
    ...(day.exercise?.km ? [t(language, 'pulseWalk', { km: day.exercise.km })] : []),
    ...(day.exercise?.yoga ? [t(language, 'pulseYoga')] : []),
  ];
  return {
    text: lines.join('\n'),
    buttons: [{ id: `relay:${elder.waId}`, title: t(language, 'btnGoodnight') }],
  };
}

/** Sends the evening card about one elder to the family members of their family. */
export async function sendPulse(elder: UserDoc, now = Date.now()): Promise<NotifyResult[]> {
  const members = await familyMembers(elder, 'family');
  if (members.length === 0) return [];
  const day = await dayActivity(elder, now);

  const results: NotifyResult[] = [];
  for (const member of members) {
    const language = languageOf(member);
    results.push(
      await notify(member, [pulseCard(elder, day, language, now)], {
        name: 'mehfil_update',
        summary: t(language, 'pulseSummary', {
          elder: elder.name ?? '',
          status: statusLine(day, language, now),
        }),
      }),
    );
  }
  elder.lastPulseAt = new Date(now);
  await elder.save();
  return results;
}

/** The evening job: a card about every elder who has family on Mehfil. */
export async function runEveningPulse(now = Date.now()) {
  const elders = await User.find({
    role: 'elder',
    step: 'done',
    familyId: { $exists: true, $ne: null },
    $or: [
      { lastPulseAt: { $exists: false } },
      { lastPulseAt: { $lt: new Date(now - MIN_GAP_MS) } },
    ],
  });
  // The card is a Family plan feature.
  const allowed = await familiesWithPlan(elders.map((e) => e.familyId));
  const withPlan = elders.filter((e) => allowedFamily(allowed, e.familyId));
  const results: NotifyResult[] = [];
  for (const elder of withPlan) results.push(...(await sendPulse(elder, now)));
  return { elders: withPlan.length, ...tally(results) };
}
