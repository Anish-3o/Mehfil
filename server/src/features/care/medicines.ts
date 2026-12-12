import { isValidObjectId, Types } from 'mongoose';
import { readPrescription } from '../../ai/care';
import { isClaudeConfigured } from '../../ai/claude';
import { languageOf, notify } from '../../bot/notify';
import type { Reply } from '../../bot/reply';
import {
  formatClock,
  mergeTimes,
  remindable,
  SCHEDULE_CODES,
  SLOTS,
  slotsOf,
  TIME_CHOICES,
  type Food,
  type Slot,
} from '../../domain/medicines';
import { t, type Language, type MessageKey } from '../../i18n/messages';
import { Medicine } from '../../models/Medicine';
import { User, type UserDoc } from '../../models/User';
import { addDays, istDay } from '../../utils/istDate';
import { familyMembers } from '../family/members';
import { cancelButton, clearDraft, setDraft, type VoiceInput } from '../voice/common';

// Medicines (Stage 5, care kept quiet in the background). A person adds their own, or a
// family member adds an elder's: typed or said ("BP tablet 5 mg", then a tap for the times),
// or read from a prescription photo and checked before reminders start. Reminders and the
// "✅ Taken" button are in reminders.ts.
//
// Buttons: med:for:<waId>, med:add:<waId>, med:photo:<waId>, med:times:<waId>,
// med:remove:<waId>, med:time:<waId>:<slot>, med:set:<waId>:<slot>:<HHMM>, med:del:<id>,
// med:slots:<code>, med:ok:<batch>, med:no:<batch>.

export const SLOT_ICON: Record<Slot, string> = {
  morning: '🌅',
  afternoon: '☀️',
  evening: '🌇',
  night: '🌙',
};
export const SLOT_KEY: Record<Slot, MessageKey> = {
  morning: 'slotMorning',
  afternoon: 'slotAfternoon',
  evening: 'slotEvening',
  night: 'slotNight',
};
const SCHEDULE_KEY: Record<(typeof SCHEDULE_CODES)[number], MessageKey> = {
  m: 'schedM',
  a: 'schedA',
  e: 'schedE',
  n: 'schedN',
  mn: 'schedMN',
  man: 'schedMAN',
  maen: 'schedMAEN',
};
const FOOD_KEY: Record<Food, MessageKey> = {
  before: 'foodBefore',
  after: 'foodAfter',
  with: 'foodWith',
};

interface MedicineLike {
  name: string;
  dose?: string | null;
  slots: string[];
  food?: string | null;
  notes?: string | null;
}

// WhatsApp limits: button titles 20 characters, list row titles 24.
const cut = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

/** "BP tablet 5 mg (after food)". */
export function medicineLabel(med: MedicineLike, language: Language): string {
  const name = med.dose && !med.name.includes(med.dose) ? `${med.name} ${med.dose}` : med.name;
  const extra = [med.food ? t(language, FOOD_KEY[med.food as Food]) : '', med.notes ?? '']
    .filter(Boolean)
    .join(', ');
  return extra ? `${name} (${extra})` : name;
}

/** "8:00 AM, 9:00 PM": the reminder times for these slots. */
export const timesText = (slots: readonly string[], times: Record<Slot, string>) =>
  SLOTS.filter((s) => slots.includes(s))
    .map((s) => formatClock(times[s]))
    .join(', ');

/** The medicines by time of day, e.g. "🌅 सकाळ – 8:00 AM\n• BP tablet 5 mg". */
export function scheduleText(
  meds: MedicineLike[],
  times: Record<Slot, string>,
  language: Language,
): string {
  const sections: string[] = [];
  for (const slot of SLOTS) {
    const due = meds.filter((m) => m.slots.includes(slot));
    if (due.length === 0) continue;
    sections.push(
      `${SLOT_ICON[slot]} ${t(language, SLOT_KEY[slot])} – ${formatClock(times[slot])}\n` +
        due.map((m) => `• ${medicineLabel(m, language)}`).join('\n'),
    );
  }
  const whenNeeded = meds.filter((m) => m.slots.length === 0);
  if (whenNeeded.length) {
    sections.push(
      `💊 ${t(language, 'medWhenNeeded')}\n` +
        whenNeeded.map((m) => `• ${medicineLabel(m, language)}`).join('\n'),
    );
  }
  return sections.join('\n\n');
}

/** Medicines being reminded today for this person. */
export function activeMedicines(waId: string, now = Date.now()) {
  const today = istDay(now).key;
  return Medicine.find({
    waId,
    active: true,
    startOn: { $lte: today },
    $or: [{ endOn: null }, { endOn: { $gte: today } }],
  }).sort({ createdAt: 1 });
}

/** The person whose medicines `user` may change: themselves, or an elder in their family. */
export async function managed(user: UserDoc, waId: string): Promise<UserDoc | null> {
  if (waId === user.waId) return user;
  if (!user.familyId) return null;
  return User.findOne({ waId, familyId: user.familyId, role: 'elder', step: 'done' });
}

/** "औषध": family members choose whose medicines; everyone else goes straight to theirs. */
export async function medicineCommand(user: UserDoc, language: Language): Promise<Reply[]> {
  const elders = user.role === 'family' ? await familyMembers(user, 'elder') : [];
  if (elders.length === 0) return medicineMenu(user, language);
  return [
    {
      text: t(language, 'medWhose'),
      buttons: [
        ...elders
          .slice(0, 2)
          .map((e) => ({ id: `med:for:${e.waId}`, title: cut(e.name ?? '', 20) })),
        { id: `med:for:${user.waId}`, title: t(language, 'btnMine') },
      ],
    },
  ];
}

/** The person's medicines, and what can be done with them. */
async function medicineMenu(person: UserDoc, language: Language): Promise<Reply[]> {
  const meds = await activeMedicines(person.waId);
  const times = mergeTimes(person.medTimes);
  const list = meds.length ? scheduleText(meds, times, language) : t(language, 'medNone');
  const row = (action: string, title: MessageKey, description: MessageKey) => ({
    id: `med:${action}:${person.waId}`,
    title: t(language, title),
    description: t(language, description),
  });
  return [
    {
      text: `${t(language, 'medListTitle', { name: person.name ?? '' })}\n\n${list}\n\n${t(language, 'medMenuBody')}`,
      list: {
        button: t(language, 'menuButton'),
        rows: [
          row('add', 'medRowAdd', 'medRowAddDesc'),
          row('photo', 'medRowPhoto', 'medRowPhotoDesc'),
          row('times', 'medRowTimes', 'medRowTimesDesc'),
          ...(meds.length ? [row('remove', 'medRowRemove', 'medRowRemoveDesc')] : []),
        ],
      },
    },
  ];
}

function slotsReply(name: string, times: Record<Slot, string>, language: Language): Reply {
  return {
    text: t(language, 'medAskSlots', { medicine: name }),
    list: {
      button: t(language, 'medSlotsButton'),
      rows: SCHEDULE_CODES.map((code) => ({
        id: `med:slots:${code}`,
        title: t(language, SCHEDULE_KEY[code]),
        description: timesText(slotsOf(code)!, times),
      })),
    },
  };
}

/** A "med:…" button, or null if it is not one. */
export async function medicineButton(
  user: UserDoc,
  buttonId: string,
  language: Language,
): Promise<Reply[] | null> {
  if (!buttonId.startsWith('med:')) return null;
  const [, action, target, slot, clock] = buttonId.split(':');

  if (action === 'slots') return chooseSlots(user, target, language);
  if (action === 'ok' || action === 'no')
    return confirmPrescription(user, action, target, language);
  if (action === 'del') return removeMedicine(user, target, language);

  const person = target ? await managed(user, target) : null;
  if (!person) return null;
  const times = mergeTimes(person.medTimes);
  switch (action) {
    case 'for':
      return medicineMenu(person, language);
    case 'add':
      await setDraft(user, { kind: 'medicine', step: 'name', to: person.waId });
      return [{ text: t(language, 'medAskName'), buttons: [cancelButton(language)], speak: true }];
    case 'photo':
      if (!isClaudeConfigured()) return [{ text: t(language, 'medAiOff') }];
      await setDraft(user, { kind: 'prescription', to: person.waId });
      return [{ text: t(language, 'medAskPhoto'), buttons: [cancelButton(language)] }];
    case 'times':
      return [
        {
          text: t(language, 'medTimesTitle', { name: person.name ?? '' }),
          list: {
            button: t(language, 'medSlotsButton'),
            rows: SLOTS.map((s) => ({
              id: `med:time:${person.waId}:${s}`,
              title: `${SLOT_ICON[s]} ${t(language, SLOT_KEY[s])}`,
              description: formatClock(times[s]),
            })),
          },
        },
      ];
    case 'time': {
      if (!(SLOTS as readonly string[]).includes(slot)) return null;
      const s = slot as Slot;
      return [
        {
          text: t(language, 'medTimePick', { slot: t(language, SLOT_KEY[s]) }),
          list: {
            button: t(language, 'medSlotsButton'),
            rows: TIME_CHOICES[s].map((c) => ({
              id: `med:set:${person.waId}:${s}:${c.replace(':', '')}`,
              title: formatClock(c),
            })),
          },
        },
      ];
    }
    case 'set': {
      const chosen = clock ? `${clock.slice(0, 2)}:${clock.slice(2)}` : '';
      if (!(SLOTS as readonly string[]).includes(slot)) return null;
      const s = slot as Slot;
      if (!TIME_CHOICES[s].includes(chosen)) return null;
      person.set(`medTimes.${s}`, chosen);
      await person.save();
      return [
        {
          text: t(language, 'medTimeSet', {
            slot: t(language, SLOT_KEY[s]),
            time: formatClock(chosen),
          }),
        },
      ];
    }
    case 'remove': {
      const meds = await activeMedicines(person.waId);
      if (meds.length === 0) return [{ text: t(language, 'medNone') }];
      return [
        {
          text: t(language, 'medRemovePick'),
          list: {
            button: t(language, 'medRowRemove'),
            rows: meds.slice(0, 10).map((m) => ({
              id: `med:del:${m.id}`,
              title: cut(m.name, 24),
              description: cut(medicineLabel(m, language), 72),
            })),
          },
        },
      ];
    }
  }
  return null;
}

/** The medicine's name (typed or said), then its times are chosen from a list. */
export async function medicineStep(
  user: UserDoc,
  input: VoiceInput,
  language: Language,
): Promise<Reply[]> {
  const draft = user.draft!;
  const person = await managed(user, draft.to ?? '');
  if (!person) {
    await clearDraft(user);
    return [{ text: t(language, 'draftCancelled') }];
  }
  const times = mergeTimes(person.medTimes);
  if (draft.step === 'slots' && draft.title) return [slotsReply(draft.title, times, language)];

  const name = input.text.replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!name) return [{ text: t(language, 'didntHear') }];
  await setDraft(user, { kind: 'medicine', step: 'slots', to: person.waId, title: name });
  return [slotsReply(name, times, language)];
}

async function chooseSlots(
  user: UserDoc,
  code: string,
  language: Language,
): Promise<Reply[] | null> {
  const draft = user.draft;
  const slots = slotsOf(code);
  if (draft?.kind !== 'medicine' || draft.step !== 'slots' || !draft.title || !slots) return null;
  const person = await managed(user, draft.to ?? '');
  await clearDraft(user);
  if (!person) return [{ text: t(language, 'draftCancelled') }];

  const medicine = await Medicine.create({
    waId: person.waId,
    familyId: person.familyId,
    addedBy: user.waId,
    name: draft.title,
    slots,
    source: 'typed',
    active: true,
    startOn: istDay().key,
  });
  const times = timesText(slots, mergeTimes(person.medTimes));
  const self = person.waId === user.waId;
  if (!self) await tellElder(user, person, medicine.name, times);
  return [
    {
      text: self
        ? t(language, 'medSavedSelf', { medicine: medicine.name, times })
        : t(language, 'medSavedFor', { medicine: medicine.name, name: person.name ?? '', times }),
      buttons: [
        { id: `med:add:${person.waId}`, title: t(language, 'btnAddAnother') },
        { id: `med:for:${person.waId}`, title: t(language, 'btnMedicines') },
      ],
    },
  ];
}

/** A family member added an elder's medicines: the elder hears it from Mehfil. */
async function tellElder(by: UserDoc, elder: UserDoc, medicine: string, times: string) {
  const text = t(languageOf(elder), 'medAddedForYou', { by: by.name ?? '', medicine, times });
  await notify(elder, [{ text, speak: true }], { name: 'mehfil_update', summary: text });
}

async function removeMedicine(
  user: UserDoc,
  id: string,
  language: Language,
): Promise<Reply[] | null> {
  if (!isValidObjectId(id)) return null;
  const medicine = await Medicine.findById(id);
  if (!medicine || !(await managed(user, medicine.waId))) return null;
  await medicine.deleteOne();
  return [{ text: t(language, 'medRemoved', { medicine: medicine.name }) }];
}

/** A prescription photo: read it, show what was read, and ask before turning reminders on. */
export async function readPrescriptionPhoto(
  user: UserDoc,
  input: VoiceInput,
  language: Language,
): Promise<Reply[]> {
  if (!input.photo)
    return [{ text: t(language, 'medPhotoNeeded'), buttons: [cancelButton(language)] }];
  const person = await managed(user, user.draft!.to ?? '');
  await clearDraft(user);
  if (!person) return [{ text: t(language, 'draftCancelled') }];
  if (!isClaudeConfigured()) return [{ text: t(language, 'medAiOff') }];

  const read = await readPrescription(input.photo, language, person.name ?? '');
  if (!read) return [{ text: t(language, 'medUnreadable') }];
  if (!read.isPrescription) return [{ text: t(language, 'medNotPrescription') }];
  if (read.medicines.length === 0) return [{ text: t(language, 'medUnreadable') }];

  const batch = new Types.ObjectId().toHexString();
  await Medicine.insertMany(
    read.medicines.map((m) => ({
      waId: person.waId,
      familyId: person.familyId,
      addedBy: user.waId,
      name: m.name,
      dose: m.dose,
      slots: m.slots,
      food: m.food ?? undefined,
      notes: m.notes || undefined,
      durationDays: m.durationDays ?? undefined,
      source: 'prescription',
      batch,
      active: false,
    })),
  );

  const times = mergeTimes(person.medTimes);
  const parts = [
    t(language, 'medRxHeader', { name: person.name ?? '' }),
    scheduleText(read.medicines, times, language),
  ];
  if (read.otherInstructions.length) {
    parts.push(
      `${t(language, 'medRxOther')}\n${read.otherInstructions.map((o) => `• ${o}`).join('\n')}`,
    );
  }
  if (read.unclear.length) {
    parts.push(`${t(language, 'medRxUnclear')}\n${read.unclear.map((u) => `• ${u}`).join('\n')}`);
  }
  parts.push(t(language, 'medRxWarning'));
  const replies: Reply[] = [{ text: parts.join('\n\n') }];
  if (remindable(read.medicines).length) {
    replies.push({
      text: t(language, 'medRxConfirm', { name: person.name ?? '' }),
      buttons: [
        { id: `med:ok:${batch}`, title: t(language, 'btnCorrect') },
        { id: `med:no:${batch}`, title: t(language, 'btnWrong') },
      ],
    });
  } else {
    replies.push({ text: t(language, 'medRxNothingToRemind') });
    await Medicine.deleteMany({ batch });
  }
  return replies;
}

/** "✅ Correct" turns on the reminders read from a photo; "❌ Wrong" throws them away. */
async function confirmPrescription(
  user: UserDoc,
  action: 'ok' | 'no',
  batch: string,
  language: Language,
): Promise<Reply[] | null> {
  const waiting = await Medicine.find({ batch, active: false, addedBy: user.waId });
  if (waiting.length === 0) return null; // already answered, or not theirs
  const person = await managed(user, waiting[0].waId);
  if (!person || action === 'no') {
    await Medicine.deleteMany({ batch, active: false });
    return [{ text: t(language, 'medRxDiscarded') }];
  }

  const today = istDay().key;
  const kept = remindable(waiting);
  for (const med of kept) {
    med.active = true;
    med.startOn = today;
    if (med.durationDays) med.endOn = addDays(today, med.durationDays - 1);
    await med.save();
  }
  // "Only when needed" medicines get no reminders, so they are not kept.
  await Medicine.deleteMany({ batch, active: false });

  const slots = [...new Set(kept.flatMap((m) => m.slots))];
  const times = timesText(slots, mergeTimes(person.medTimes));
  if (person.waId !== user.waId) {
    await tellElder(user, person, kept.map((m) => m.name).join(', '), times);
  }
  return [
    {
      text: t(language, 'medRxSaved', { times }),
      buttons: [{ id: `med:for:${person.waId}`, title: t(language, 'btnMedicines') }],
    },
  ];
}
