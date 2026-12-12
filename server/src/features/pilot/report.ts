import type { Reply } from '../../bot/reply';
import { notify, tally, type NotifyResult } from '../../bot/notify';
import { env } from '../../config/env';
import { normalize } from '../../domain/matching';
import { Alert } from '../../models/Alert';
import { DailyActivity } from '../../models/DailyActivity';
import { FamilyTambola } from '../../models/FamilyTambola';
import { Capsule } from '../../models/Capsule';
import { Feedback } from '../../models/Feedback';
import { DoseLog } from '../../models/DoseLog';
import { Keepsake } from '../../models/Keepsake';
import { Exercise } from '../../models/Exercise';
import { Medicine } from '../../models/Medicine';
import { Visit } from '../../models/Visit';
import { GameResult } from '../../models/GameResult';
import { Story } from '../../models/Story';
import { Ukhana } from '../../models/Ukhana';
import { User, type UserDoc } from '../../models/User';
import { istDay } from '../../utils/istDate';

// The pilot report (Stage 3): is Mehfil working for elders? The pilot succeeds if most
// elders are still active after 3 weeks (MEHFIL_PLAN.md). The pilot team (ADMIN_NUMBERS) can
// send "report" to the bot, and gets it every Sunday; /api/admin/report gives the same as JSON.
// Only counts and feedback are shown, never chat content.

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;
const RETENTION_WEEKS = [1, 2, 3] as const;

export interface PilotReport {
  day: string;
  people: { elders: number; family: number; connectedFamilies: number };
  active: { eldersToday: number; elders7d: number; family7d: number };
  /** Of the elders who joined at least `week` weeks ago, how many wrote during that week. */
  retention: { week: number; joined: number; active: number }[];
  last7d: {
    elderMessages: number;
    voiceShare: number; // 0–1
    games: Record<string, number>;
    stories: number;
    ukhane: number;
    votes: number;
    familyTambola: number;
    sos: number;
    quietAlerts: number;
  };
  /** Stage 4: elders sharing their voice. */
  voice: {
    /** Elders who sent at least one voice note in the last 7 days. */
    elders7d: number;
    /** Elders who added a recording to the family treasure in the last 7 days. */
    sharingElders7d: number;
    keepsakes7d: Record<string, number>;
    questionsAsked7d: number;
    questionsAnswered7d: number;
    capsulesSealed7d: number;
  };
  /** Stage 5: medicine reminders. */
  care: {
    /** People with at least one medicine being reminded. */
    peopleWithMedicines: number;
    reminders7d: number;
    taken7d: number;
    missedAlerts7d: number;
    /** Virtual Wari and yoga. */
    walkers7d: number;
    walkKm7d: number;
    yogaSessions7d: number;
    doctorVisits7d: number;
  };
  feedback: {
    love: number;
    ok: number;
    dislike: number;
    latest: { name: string; role: string; rating: string; comment?: string; day: string }[];
  };
}

/** "2026-12-12" → the same day number as istDay().index. */
const dayIndex = (key: string) => Math.floor(Date.parse(`${key}T00:00:00Z`) / DAY_MS);

export async function pilotReport(now = Date.now()): Promise<PilotReport> {
  const today = istDay(now);
  const weekAgo = new Date(now - WEEK_MS);
  const people = await User.find({ step: 'done' });
  const elders = people.filter((p) => p.role === 'elder');
  const family = people.filter((p) => p.role === 'family');
  const elderIds = new Set(elders.map((e) => e.waId));

  // Families with at least one elder and one family member: the people Mehfil is for.
  const familiesWith = (list: UserDoc[]) => new Set(list.map((p) => String(p.familyId ?? '')));
  const withElder = familiesWith(elders);
  const connectedFamilies = [...familiesWith(family)].filter((f) => f && withElder.has(f)).length;

  const activity = await DailyActivity.find({ waId: { $in: people.map((p) => p.waId) } }).lean();
  const recent = activity.filter((a) => dayIndex(a.day) > today.index - 7);
  const activeIn = (rows: typeof activity, ids: Set<string>) =>
    new Set(rows.filter((a) => ids.has(a.waId)).map((a) => a.waId)).size;
  const familyIds = new Set(family.map((f) => f.waId));

  // Retention, counted from the day each elder said yes to the privacy note.
  const daysOf = new Map<string, number[]>();
  for (const a of activity) daysOf.set(a.waId, [...(daysOf.get(a.waId) ?? []), dayIndex(a.day)]);
  const retention = RETENTION_WEEKS.map((week) => {
    let joined = 0;
    let active = 0;
    for (const elder of elders) {
      if (!elder.consentAt) continue;
      const start = istDay(elder.consentAt.getTime()).index;
      if (start + 7 * week > today.index) continue; // that week is not over yet
      joined++;
      const from = start + 7 * (week - 1) + 1;
      const to = start + 7 * week;
      if ((daysOf.get(elder.waId) ?? []).some((d) => d >= from && d <= to)) active++;
    }
    return { week, joined, active };
  });

  const elderRows = recent.filter((a) => elderIds.has(a.waId));
  const elderMessages = elderRows.reduce((sum, a) => sum + (a.messages ?? 0), 0);
  const elderVoice = elderRows.reduce((sum, a) => sum + (a.voice ?? 0), 0);

  const since = { $gte: weekAgo };
  const voiceElders = new Set(
    recent.filter((a) => elderIds.has(a.waId) && (a.voice ?? 0) > 0).map((a) => a.waId),
  );
  const [keepsakes, questionsAsked, questionsAnswered, capsulesSealed] = await Promise.all([
    Keepsake.find({ createdAt: since, kind: { $ne: 'advice' } }).lean(),
    Keepsake.countDocuments({ kind: 'advice', createdAt: since }),
    Keepsake.countDocuments({ kind: 'advice', answeredAt: since }),
    Capsule.countDocuments({ createdAt: since }),
  ]);
  const keepsakes7d: Record<string, number> = {};
  for (const k of keepsakes) keepsakes7d[k.kind] = (keepsakes7d[k.kind] ?? 0) + 1;
  const answeredElders = await Keepsake.distinct('waId', { kind: 'advice', answeredAt: since });
  const sharingElders = new Set(
    [...keepsakes.map((k) => k.waId), ...answeredElders].filter((w) => elderIds.has(w)),
  );
  const [gameRows, stories, ukhane, voteRows, familyTambola, sos, quietAlerts, ratings, latest] =
    await Promise.all([
      GameResult.aggregate<{ _id: string; n: number }>([
        { $match: { createdAt: since } },
        { $group: { _id: '$game', n: { $sum: 1 } } },
      ]),
      Story.countDocuments({ createdAt: since }),
      Ukhana.countDocuments({ createdAt: since }),
      Ukhana.aggregate<{ n: number }>([
        { $unwind: '$votes' },
        { $match: { 'votes.at': since } },
        { $count: 'n' },
      ]),
      FamilyTambola.countDocuments({ createdAt: since, 'players.1': { $exists: true } }),
      Alert.countDocuments({ kind: 'sos', createdAt: since }),
      Alert.countDocuments({ kind: 'inactive', createdAt: since }),
      Feedback.aggregate<{ _id: string; n: number }>([
        { $group: { _id: '$rating', n: { $sum: 1 } } },
      ]),
      Feedback.find().sort({ createdAt: -1 }).limit(5).lean(),
    ]);

  const [
    medicinePeople,
    reminders7d,
    taken7d,
    missedAlerts7d,
    walks,
    yogaSessions7d,
    doctorVisits7d,
  ] = await Promise.all([
    Medicine.distinct('waId', { active: true }),
    DoseLog.countDocuments({ sentAt: since, result: { $in: ['sent', 'templated'] } }),
    DoseLog.countDocuments({ sentAt: since, takenAt: { $ne: null } }),
    DoseLog.countDocuments({ familyNotifiedAt: since }),
    Exercise.find({ kind: 'walk', createdAt: since }).lean(),
    Exercise.countDocuments({ kind: 'yoga', createdAt: since }),
    Visit.countDocuments({ createdAt: since }),
  ]);

  const nameOf = new Map(people.map((p) => [p.waId, p.name ?? p.waId]));
  const ratingCount = (r: string) => ratings.find((x) => x._id === r)?.n ?? 0;

  return {
    day: today.key,
    people: { elders: elders.length, family: family.length, connectedFamilies },
    active: {
      eldersToday: activeIn(
        activity.filter((a) => a.day === today.key),
        elderIds,
      ),
      elders7d: activeIn(recent, elderIds),
      family7d: activeIn(recent, familyIds),
    },
    retention,
    last7d: {
      elderMessages,
      voiceShare: elderMessages ? elderVoice / elderMessages : 0,
      games: Object.fromEntries(gameRows.map((g) => [g._id, g.n])),
      stories,
      ukhane,
      votes: voteRows[0]?.n ?? 0,
      familyTambola,
      sos,
      quietAlerts,
    },
    voice: {
      elders7d: voiceElders.size,
      sharingElders7d: sharingElders.size,
      keepsakes7d,
      questionsAsked7d: questionsAsked,
      questionsAnswered7d: questionsAnswered,
      capsulesSealed7d: capsulesSealed,
    },
    care: {
      peopleWithMedicines: medicinePeople.length,
      reminders7d,
      taken7d,
      missedAlerts7d,
      walkers7d: new Set(walks.map((w) => w.waId)).size,
      walkKm7d: Math.round(walks.reduce((sum, w) => sum + (w.km ?? 0), 0)),
      yogaSessions7d,
      doctorVisits7d,
    },
    feedback: {
      love: ratingCount('love'),
      ok: ratingCount('ok'),
      dislike: ratingCount('dislike'),
      latest: latest.map((f) => ({
        name: nameOf.get(f.waId) ?? f.waId,
        role: f.role ?? '',
        rating: f.rating,
        ...(f.comment ? { comment: f.comment } : {}),
        day: istDay(f.createdAt.getTime()).key,
      })),
    },
  };
}

const RATING_ICON: Record<string, string> = { love: '😍', ok: '🙂', dislike: '🙁' };
const pct = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : '–');

/** The report as one WhatsApp message (English: it is for the pilot team). */
export function reportText(r: PilotReport): string {
  const games = Object.entries(r.last7d.games)
    .sort((a, b) => b[1] - a[1])
    .map(([game, n]) => `${game} ${n}`)
    .join(', ');
  const lines = [
    `📊 *Mehfil pilot report* · ${r.day}`,
    '',
    `👵 Elders: ${r.people.elders} · 👪 family members: ${r.people.family} · connected families: ${r.people.connectedFamilies}`,
    `✅ Active elders: ${r.active.eldersToday} today, ${r.active.elders7d} in the last 7 days (${pct(r.active.elders7d, r.people.elders)})`,
    `👪 Active family members (7 days): ${r.active.family7d}`,
    '',
    '*Still coming back* (elders who wrote in that week after joining):',
    ...r.retention.map(
      (w) =>
        `Week ${w.week}: ${w.joined ? `${w.active}/${w.joined} (${pct(w.active, w.joined)})` : 'nobody that far yet'}`,
    ),
    '',
    '*Last 7 days*',
    `💬 Elder messages: ${r.last7d.elderMessages} (${Math.round(r.last7d.voiceShare * 100)}% voice)`,
    `🎮 Games: ${games || 'none'}`,
    `🗣️ Stories: ${r.last7d.stories} · 💍 ukhane: ${r.last7d.ukhane} (⭐ votes: ${r.last7d.votes}) · 🎱 family Tambola: ${r.last7d.familyTambola}`,
    `🚨 SOS: ${r.last7d.sos} · 🔔 quiet-day alerts: ${r.last7d.quietAlerts}`,
    '',
    '*Voice (last 7 days)*',
    `🎙️ Elders who shared a recording: ${r.voice.sharingElders7d}/${r.people.elders} (${pct(r.voice.sharingElders7d, r.people.elders)}) · sent any voice note: ${r.voice.elders7d}`,
    `🧰 Treasure: ${
      Object.entries(r.voice.keepsakes7d)
        .map(([kind, n]) => `${kind} ${n}`)
        .join(', ') || 'nothing new'
    }`,
    `🙋 Ask Aaji: ${r.voice.questionsAsked7d} asked, ${r.voice.questionsAnswered7d} answered · ⏳ capsules sealed: ${r.voice.capsulesSealed7d}`,
    '',
    '*Care (last 7 days)*',
    `💊 People with medicine reminders: ${r.care.peopleWithMedicines} · reminders sent: ${r.care.reminders7d}, marked taken: ${r.care.taken7d} (${pct(r.care.taken7d, r.care.reminders7d)}) · missed, family told: ${r.care.missedAlerts7d}`,
    `🚩 Wari walkers: ${r.care.walkers7d} (${r.care.walkKm7d} km) · 🧘 yoga sessions: ${r.care.yogaSessions7d} · 🩺 doctor visits recorded: ${r.care.doctorVisits7d}`,
    '',
    `*Feedback* (all time): 😍 ${r.feedback.love} · 🙂 ${r.feedback.ok} · 🙁 ${r.feedback.dislike}`,
    ...r.feedback.latest.map(
      (f) =>
        `${RATING_ICON[f.rating] ?? ''} ${f.name} (${f.role}, ${f.day})${f.comment ? `: ${f.comment}` : ''}`,
    ),
  ];
  return lines.join('\n');
}

export const isAdmin = (user: UserDoc) => env.ADMIN_NUMBERS.includes(user.waId);

const REPORT_WORDS = ['report', 'pilot report', 'रिपोर्ट', 'अहवाल'].map(normalize);
export const isReportRequest = (text?: string) =>
  Boolean(text) && REPORT_WORDS.includes(normalize(text!));

export async function reportReply(): Promise<Reply[]> {
  return [{ text: reportText(await pilotReport()) }];
}

/** Part of the Sunday job: the report to every admin who has used the bot. */
export async function sendReportToAdmins(now = Date.now()) {
  if (env.ADMIN_NUMBERS.length === 0) return { admins: 0 };
  const text = reportText(await pilotReport(now));
  const admins = await User.find({ waId: { $in: env.ADMIN_NUMBERS } });
  const results: NotifyResult[] = [];
  for (const admin of admins) {
    results.push(
      await notify(admin, [{ text }], {
        name: 'mehfil_update',
        summary: 'The weekly Mehfil pilot report is ready. Send "report" to see it.',
      }),
    );
  }
  return { admins: admins.length, ...tally(results) };
}
