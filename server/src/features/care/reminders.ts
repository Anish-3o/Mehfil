import { isValidObjectId } from 'mongoose';
import { languageOf, notify, sendIfOpen, tally, type NotifyResult } from '../../bot/notify';
import type { Reply } from '../../bot/reply';
import { dueSlot, formatClock, mergeTimes, type Slot } from '../../domain/medicines';
import { t, type Language } from '../../i18n/messages';
import { DoseLog } from '../../models/DoseLog';
import { Medicine } from '../../models/Medicine';
import { User, type UserDoc } from '../../models/User';
import { istDay, istMinutes } from '../../utils/istDate';
import { allowedFamily, familiesWithPlan } from '../billing/access';
import { familyMembers } from '../family/members';
import { medicineLabel, SLOT_KEY } from './medicines';

// Medicine reminders, ported from legacy/python/app/features/reminders.py.
//
// The reminders job (/api/cron/reminders, every 15 minutes from an outside scheduler, see
// README) does three things:
//   1. When one of a person's reminder times has just come, send one reminder listing the
//      medicines for that time, with a "✅ Taken" button. Each person, day and time is
//      reminded once, even if the job runs twice.
//   2. If an elder has not tapped "Taken" an hour later, tell their family, gently.
//   3. (Old reminders are removed by the database after 90 days.)

/** Reminders go out up to 30 minutes after their time, so a late scheduler still works. */
export const WINDOW_MINUTES = 30;
/** The family hears about a reminder not marked taken after an hour. */
export const MISSED_AFTER_MS = 60 * 60 * 1000;
// "Taken" typed later still counts within 12 hours.
const TAKEN_WINDOW_MS = 12 * 60 * 60 * 1000;

const isDuplicate = (err: unknown) => (err as { code?: number })?.code === 11000;

/** Sends the due reminders and the missed-dose notes to family. */
export async function runReminders(now = Date.now()) {
  const day = istDay(now).key;
  const minutes = istMinutes(now);
  const meds = await Medicine.find({
    active: true,
    startOn: { $lte: day },
    $or: [{ endOn: null }, { endOn: { $gte: day } }],
  }).sort({ createdAt: 1 });

  const byPerson = new Map<string, typeof meds>();
  for (const med of meds) byPerson.set(med.waId, [...(byPerson.get(med.waId) ?? []), med]);
  const found = await User.find({ waId: { $in: [...byPerson.keys()] }, step: 'done' });
  // Medicine reminders are a Family plan feature.
  const allowed = await familiesWithPlan(found.map((p) => p.familyId));
  const people = found.filter((p) => allowedFamily(allowed, p.familyId));

  let reminded = 0;
  const results: NotifyResult[] = [];
  for (const person of people) {
    const times = mergeTimes(person.medTimes);
    const slot = dueSlot(minutes, times, WINDOW_MINUTES);
    if (!slot) continue;
    const due = byPerson.get(person.waId)!.filter((m) => m.slots.includes(slot));
    if (due.length === 0) continue;

    const lang = languageOf(person);
    const medicines = due.map((m) => medicineLabel(m, lang)).join('\n');
    let log;
    try {
      log = await DoseLog.create({ waId: person.waId, day, slot, medicines });
    } catch (err) {
      if (isDuplicate(err)) continue; // already reminded for this time today
      throw err;
    }

    const params = { slot: t(lang, SLOT_KEY[slot]), time: formatClock(times[slot]) };
    const result = await notify(
      person,
      [
        {
          text: t(lang, 'medReminder', {
            ...params,
            name: person.name ?? '',
            medicines: medicines.replace(/^/gm, '• '),
          }),
          buttons: [{ id: `taken:${log.id}`, title: t(lang, 'btnTaken') }],
          speak: true,
        },
      ],
      {
        name: 'mehfil_update',
        summary: t(lang, 'medReminderLine', {
          slot: params.slot,
          medicines: due.map((m) => m.name).join(', '),
        }),
      },
    );
    results.push(result);
    if (result === 'failed') {
      await log.deleteOne(); // the next run tries again
      continue;
    }
    log.result = result;
    log.sentAt = new Date(now);
    await log.save();
    reminded++;
  }

  return { reminded, ...tally(results), missed: await alertMissed(now) };
}

/** Reminders an elder has not marked taken after an hour: tell their family, once. */
async function alertMissed(now: number) {
  const logs = await DoseLog.find({
    takenAt: null,
    familyNotifiedAt: null,
    result: { $in: ['sent', 'templated'] },
    sentAt: { $lt: new Date(now - MISSED_AFTER_MS), $gt: new Date(now - TAKEN_WINDOW_MS) },
  });
  let elders = 0;
  const results: NotifyResult[] = [];
  for (const log of logs) {
    log.familyNotifiedAt = new Date(now);
    await log.save();
    const elder = await User.findOne({ waId: log.waId, role: 'elder' });
    if (!elder) continue; // only elders' families are told
    elders++;
    const times = mergeTimes(elder.medTimes);
    for (const member of await familyMembers(elder, 'family')) {
      const lang = languageOf(member);
      const params = {
        name: elder.name ?? '',
        slot: t(lang, SLOT_KEY[log.slot as Slot]),
        time: formatClock(times[log.slot as Slot]),
      };
      results.push(
        await notify(
          member,
          [
            {
              text: t(lang, 'medMissedFamily', {
                ...params,
                medicines: log.medicines.replace(/^/gm, '• '),
              }),
              buttons: [{ id: `relay:${elder.waId}`, title: t(lang, 'btnSendMessage') }],
            },
          ],
          { name: 'mehfil_update', summary: t(lang, 'medMissedLine', params) },
        ),
      );
    }
  }
  return { elders, ...tally(results) };
}

/** Marks a reminder taken: the tapped one, or with "घेतली" typed, the latest one open. */
async function markTaken(user: UserDoc, logId?: string) {
  if (logId) {
    if (!isValidObjectId(logId)) return null;
    return DoseLog.findOne({ _id: logId, waId: user.waId });
  }
  return DoseLog.findOne({
    waId: user.waId,
    takenAt: null,
    sentAt: { $gt: new Date(Date.now() - TAKEN_WINDOW_MS) },
  }).sort({ sentAt: -1 });
}

/** "✅ Taken" (a "taken:<id>" button) or "घेतली" typed. */
export async function takenReply(
  user: UserDoc,
  language: Language,
  logId?: string,
): Promise<Reply[]> {
  const log = await markTaken(user, logId);
  if (!log) return [{ text: t(language, 'medNothingToMark') }];
  if (!log.takenAt) {
    log.takenAt = new Date();
    await log.save();
    // The family was already told it was missed: now they can stop worrying.
    if (log.familyNotifiedAt && user.role === 'elder') {
      for (const member of await familyMembers(user, 'family')) {
        const lang = languageOf(member);
        await sendIfOpen(member, [
          {
            text: t(lang, 'medTakenLate', {
              name: user.name ?? '',
              slot: t(lang, SLOT_KEY[log.slot as Slot]),
            }),
          },
        ]);
      }
    }
  }
  return [{ text: t(language, 'medTakenAck'), speak: true }];
}

/** A "taken:<id>" button, or null. */
export async function takenButton(
  user: UserDoc,
  buttonId: string,
  language: Language,
): Promise<Reply[] | null> {
  if (!buttonId.startsWith('taken:')) return null;
  return takenReply(user, language, buttonId.slice('taken:'.length));
}

/** For the evening Family Pulse: reminders sent in the last 24 hours, and how many were taken. */
export async function doseCounts(waId: string, now = Date.now()) {
  const logs = await DoseLog.find({
    waId,
    result: { $in: ['sent', 'templated'] },
    sentAt: { $gte: new Date(now - 24 * 60 * 60 * 1000) },
  }).lean();
  return { total: logs.length, taken: logs.filter((l) => l.takenAt).length };
}
