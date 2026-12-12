import type { Types } from 'mongoose';
import { languageOf, notify, sendIfOpen } from '../../bot/notify';
import type { Reply } from '../../bot/reply';
import { WARI_STOPS } from '../../culture/wari';
import { parseWalk, progressBar, stopsCrossed, wariPosition, type Walk } from '../../domain/wari';
import { t, type Language } from '../../i18n/messages';
import { Exercise } from '../../models/Exercise';
import { User, type UserDoc } from '../../models/User';
import { istDay, istDayAfter } from '../../utils/istDate';
import { familyMembers } from '../family/members';
import { clearDraft, setDraft, type VoiceInput } from '../voice/common';

// Virtual Wari (Stage 5): every walk anyone in the family logs adds up, as if the family were
// walking with the palkhi from Alandi to Pandharpur (culture/wari.ts). Reaching a stop is
// shared with the family; reaching Pandharpur is celebrated, and the next Wari begins.
//
// Buttons: walk:15, walk:30 (minutes), walk:other (type or say it).

/** At most this much counts for one person in one day. */
export const MAX_DAY_KM = 20;

/** Walks counted together: the whole family's, or one person's if they have no family. */
const groupOf = (user: UserDoc): { familyId: Types.ObjectId } | { waId: string; familyId: null } =>
  user.familyId ? { familyId: user.familyId } : { waId: user.waId, familyId: null };

const round = (km: number) => Math.round(km * 10) / 10;

async function sumKm(match: Record<string, unknown>): Promise<number> {
  const [row] = await Exercise.aggregate<{ km: number }>([
    { $match: { kind: 'walk', ...match } },
    { $group: { _id: null, km: { $sum: '$km' } } },
  ]);
  return row?.km ?? 0;
}

export const familyKm = (user: UserDoc) => sumKm(groupOf(user));

const walkButtons = (language: Language) => [
  { id: 'walk:15', title: t(language, 'btnWalk15') },
  { id: 'walk:30', title: t(language, 'btnWalk30') },
  { id: 'walk:other', title: t(language, 'btnWalkOther') },
];

/** "वारी": where the family is, who walked this week, and buttons to log today's walk. */
export async function wariCommand(user: UserDoc, language: Language): Promise<Reply[]> {
  const total = await familyKm(user);
  const pos = wariPosition(total);
  const lines = [
    t(language, 'wariTitle'),
    '',
    t(language, 'wariStatus', {
      bar: progressBar(pos.km),
      km: round(total),
      stop: WARI_STOPS[pos.reached].name[language],
      next: WARI_STOPS[pos.next].name[language],
      left: round(pos.kmToNext),
    }),
  ];
  if (pos.laps > 0) lines.push(t(language, 'wariLaps', { laps: pos.laps }));

  // This week's walkers (the last 7 IST days), most first.
  const since = istDayAfter(Date.now(), -6).key;
  const rows = await Exercise.aggregate<{ _id: string; km: number }>([
    { $match: { kind: 'walk', day: { $gte: since }, ...groupOf(user) } },
    { $group: { _id: '$waId', km: { $sum: '$km' } } },
    { $sort: { km: -1 } },
  ]);
  if (rows.length) {
    const people = await User.find({ waId: { $in: rows.map((r) => r._id) } });
    const name = new Map(people.map((p) => [p.waId, p.name ?? '']));
    const list = rows.map((r) => `${name.get(r._id) ?? ''} ${round(r.km)} km`).join(', ');
    lines.push(t(language, 'wariWeek', { list }));
  }
  return [
    { text: lines.join('\n') },
    { text: t(language, 'wariAskWalk'), buttons: walkButtons(language), speak: true },
  ];
}

/** A "walk:…" button, or null. */
export async function walkButton(
  user: UserDoc,
  buttonId: string,
  language: Language,
): Promise<Reply[] | null> {
  if (!buttonId.startsWith('walk:')) return null;
  const choice = buttonId.slice('walk:'.length);
  if (choice === 'other') {
    await setDraft(user, { kind: 'walk' });
    return [{ text: t(language, 'wariAskAmount'), speak: true }];
  }
  const minutes = Number(choice);
  if (![15, 30].includes(minutes)) return null;
  return logWalk(user, parseWalk(`${minutes} min`)!, language);
}

/** The amount typed or said after "✍️ Other". */
export async function walkStep(
  user: UserDoc,
  input: VoiceInput,
  language: Language,
): Promise<Reply[]> {
  await clearDraft(user);
  const walk = parseWalk(input.text);
  if (!walk) {
    return [{ text: t(language, 'wariBadAmount'), buttons: walkButtons(language), speak: true }];
  }
  return logWalk(user, walk, language);
}

async function logWalk(user: UserDoc, walk: Walk, language: Language): Promise<Reply[]> {
  const day = istDay().key;
  const today = await sumKm({ waId: user.waId, day });
  const km = round(Math.min(walk.km, MAX_DAY_KM - today));
  if (km <= 0) return [{ text: t(language, 'wariDayFull', { max: MAX_DAY_KM }), speak: true }];

  const before = await familyKm(user);
  await Exercise.create({
    waId: user.waId,
    familyId: user.familyId,
    kind: 'walk',
    day,
    km,
    minutes: walk.minutes,
  });
  const after = before + km;
  const replies: Reply[] = [
    { text: t(language, 'wariLogged', { km, total: round(after) }), speak: true },
  ];

  for (const { stop, lap } of stopsCrossed(before, after)) {
    const place = WARI_STOPS[stop];
    const last = stop === WARI_STOPS.length - 1;
    const said = (lang: Language) =>
      [place.note?.[lang] ?? '', last ? t(lang, 'wariNewLap', { lap: lap + 1 }) : '']
        .filter(Boolean)
        .join('\n');
    replies.push({
      text: t(language, 'wariReached', { stop: place.name[language], note: said(language) }),
      speak: true,
    });
    for (const member of await familyMembers(user)) {
      const lang = languageOf(member);
      const text = t(lang, 'wariReachedFamily', {
        name: user.name ?? '',
        stop: place.name[lang],
        note: said(lang),
      });
      const message = [{ text, buttons: [{ id: 'cmd:wari', title: t(lang, 'btnLogWalk') }] }];
      // Reaching Pandharpur is worth a template; the other stops only while the chat is open.
      if (last) await notify(member, message, { name: 'mehfil_update', summary: text });
      else await sendIfOpen(member, message);
    }
  }
  return replies;
}

/** For the evening Family Pulse: km walked and whether yoga was done, in the last 24 hours. */
export async function exerciseToday(waId: string, now = Date.now()) {
  const rows = await Exercise.find({
    waId,
    createdAt: { $gte: new Date(now - 24 * 60 * 60 * 1000) },
  }).lean();
  return {
    km: round(rows.filter((r) => r.kind === 'walk').reduce((sum, r) => sum + (r.km ?? 0), 0)),
    yoga: rows.some((r) => r.kind === 'yoga'),
  };
}
