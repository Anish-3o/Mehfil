import { isValidObjectId } from 'mongoose';
import { summarizeVisit } from '../../ai/care';
import { isClaudeConfigured } from '../../ai/claude';
import { languageOf, notify } from '../../bot/notify';
import type { Reply } from '../../bot/reply';
import { mergeTimes, remindable } from '../../domain/medicines';
import { t, type Language } from '../../i18n/messages';
import { Medicine } from '../../models/Medicine';
import { User, type UserDoc } from '../../models/User';
import { Visit, type VisitDoc } from '../../models/Visit';
import { istDay } from '../../utils/istDate';
import { formatDayKey } from '../family/birthday';
import { familyMembers } from '../family/members';
import { cancelButton, clearDraft, loadRecording, saveRecording, setDraft } from '../voice/common';
import type { VoiceInput } from '../voice/common';
import { managed, scheduleText } from './medicines';

// Doctor visits (Stage 5), ported from legacy/python/app/features/visits.py. At the doctor's,
// a family member (or the elder) records what the doctor says, or types it. Claude makes a
// short summary in plain words, using only the doctor's words; it goes to the elder and the
// family, each in their language, with the recording to listen to again. Medicines in it can
// become reminders with one tap (the same "med:ok" buttons as a prescription photo).
//
// Buttons: visit:for:<waId>, visit:rec:<waId>, visit:list:<waId>, visit:show:<id>,
// visit:play:<id>.

/** Shorter than this, it is probably a cut-off recording, not the doctor's advice. */
const MIN_CHARS = 20;

/** "डॉक्टर": family members choose whose visit; everyone else goes straight to theirs. */
export async function doctorCommand(user: UserDoc, language: Language): Promise<Reply[]> {
  const elders = user.role === 'family' ? await familyMembers(user, 'elder') : [];
  if (elders.length === 0) return doctorMenu(user, language);
  const cut = (s: string) => (s.length > 20 ? `${s.slice(0, 19)}…` : s);
  return [
    {
      text: t(language, 'doctorWhose'),
      buttons: [
        ...elders.slice(0, 2).map((e) => ({ id: `visit:for:${e.waId}`, title: cut(e.name ?? '') })),
        { id: `visit:for:${user.waId}`, title: t(language, 'btnMine') },
      ],
    },
  ];
}

async function doctorMenu(person: UserDoc, language: Language): Promise<Reply[]> {
  const hasVisits = await Visit.exists({ waId: person.waId });
  return [
    {
      text: t(language, 'doctorMenu', { name: person.name ?? '' }),
      buttons: [
        { id: `visit:rec:${person.waId}`, title: t(language, 'btnRecordVisit') },
        ...(hasVisits
          ? [{ id: `visit:list:${person.waId}`, title: t(language, 'btnPastVisits') }]
          : []),
      ],
    },
  ];
}

/** May `user` see this visit? The patient, and anyone in the patient's family. */
async function canSee(user: UserDoc, visit: VisitDoc): Promise<boolean> {
  if (visit.waId === user.waId) return true;
  return Boolean(user.familyId && visit.familyId?.equals(user.familyId));
}

const bullets = (title: string, items: string[]) =>
  items.length ? `${title}\n${items.map((i) => `• ${i}`).join('\n')}` : '';

/** The visit as a card. `full` adds the lists, which are in the recorder's language. */
function visitCard(
  visit: VisitDoc,
  patient: string,
  language: Language,
  full: boolean,
  medicines = '',
): string {
  const parts = [
    t(language, 'doctorCardTitle', {
      name: patient,
      date: formatDayKey(istDay(visit.createdAt.getTime()).key, language),
    }),
    visit.summary[language] || visit.summary.en || '',
  ];
  if (full) {
    if (medicines) parts.push(`${t(language, 'doctorMedicines')}\n${medicines}`);
    parts.push(bullets(t(language, 'doctorFood'), visit.foodAdvice));
    parts.push(bullets(t(language, 'doctorTests'), visit.tests));
    if (visit.nextVisit) parts.push(t(language, 'doctorNext', { when: visit.nextVisit }));
    parts.push(bullets(t(language, 'medRxUnclear'), visit.unclear));
  }
  parts.push(t(language, 'doctorWarning'));
  return parts.filter(Boolean).join('\n\n');
}

const listenButton = (visit: VisitDoc, language: Language) =>
  visit.recordingId ? [{ id: `visit:play:${visit.id}`, title: t(language, 'btnListen') }] : [];

/** A "visit:…" button, or null. */
export async function visitButton(
  user: UserDoc,
  buttonId: string,
  language: Language,
): Promise<Reply[] | null> {
  if (!buttonId.startsWith('visit:')) return null;
  const [, action, target] = buttonId.split(':');

  if (action === 'show' || action === 'play') {
    if (!isValidObjectId(target)) return null;
    const visit = await Visit.findById(target);
    if (!visit || !(await canSee(user, visit))) return null;
    if (action === 'play') {
      const audio = await loadRecording(visit.recordingId);
      return audio ? [{ text: t(language, 'btnListen'), audio }] : null;
    }
    const patient = await User.findOne({ waId: visit.waId });
    return [
      {
        text: visitCard(visit, patient?.name ?? '', language, true),
        buttons: listenButton(visit, language),
      },
    ];
  }

  const person = target ? await managed(user, target) : null;
  if (!person) return null;
  switch (action) {
    case 'for':
      return doctorMenu(person, language);
    case 'rec':
      if (!isClaudeConfigured()) return [{ text: t(language, 'doctorAiOff') }];
      await setDraft(user, { kind: 'visit', to: person.waId });
      return [
        {
          text: t(language, 'doctorAskRecord', { name: person.name ?? '' }),
          buttons: [cancelButton(language)],
        },
      ];
    case 'list': {
      const visits = await Visit.find({ waId: person.waId }).sort({ createdAt: -1 }).limit(10);
      if (visits.length === 0) return [{ text: t(language, 'doctorNoVisits') }];
      return [
        {
          text: t(language, 'doctorPastTitle', { name: person.name ?? '' }),
          list: {
            button: t(language, 'btnPastVisits'),
            rows: visits.map((v) => ({
              id: `visit:show:${v.id}`,
              title: formatDayKey(istDay(v.createdAt.getTime()).key, language),
              description: (v.summary[language] || v.summary.en || '').slice(0, 72),
            })),
          },
        },
      ];
    }
  }
  return null;
}

/** What the doctor said (a voice note's words, or typed): summarise it and share it. */
export async function visitStep(
  user: UserDoc,
  input: VoiceInput,
  language: Language,
): Promise<Reply[]> {
  const text = input.text.trim();
  if (text.length < MIN_CHARS) {
    return [{ text: t(language, 'doctorTooShort'), buttons: [cancelButton(language)] }];
  }
  const person = await managed(user, user.draft!.to ?? '');
  await clearDraft(user);
  if (!person) return [{ text: t(language, 'draftCancelled') }];
  if (!isClaudeConfigured()) return [{ text: t(language, 'doctorAiOff') }];

  const name = person.name ?? '';
  const summary = await summarizeVisit(text, language, name);
  if (!summary) return [{ text: t(language, 'error') }];

  const visit = (await Visit.create({
    waId: person.waId,
    familyId: person.familyId,
    recordedBy: user.waId,
    transcript: text.slice(0, 20000),
    recordingId: await saveRecording(user.waId, input.voice),
    summary: summary.summary,
    foodAdvice: summary.foodAdvice,
    tests: summary.tests,
    nextVisit: summary.nextVisit ?? undefined,
    unclear: summary.unclear,
  })) as VisitDoc;

  // Medicines wait for "⏰ Set reminders", like those read from a prescription photo.
  const batch = visit.id as string;
  const toRemind = remindable(summary.medicines);
  if (toRemind.length) {
    await Medicine.insertMany(
      toRemind.map((m) => ({
        waId: person.waId,
        familyId: person.familyId,
        addedBy: user.waId,
        name: m.name,
        dose: m.dose,
        slots: m.slots,
        food: m.food ?? undefined,
        notes: m.notes || undefined,
        durationDays: m.durationDays ?? undefined,
        source: 'visit',
        batch,
        active: false,
      })),
    );
  }

  const medicines = summary.medicines.length
    ? scheduleText(summary.medicines, mergeTimes(person.medTimes), language)
    : '';
  const replies: Reply[] = [
    {
      text: visitCard(visit, name, language, true, medicines),
      buttons: listenButton(visit, language),
    },
  ];
  if (toRemind.length) {
    replies.push({
      text: t(language, 'doctorSetReminders', { name }),
      buttons: [
        { id: `med:ok:${batch}`, title: t(language, 'btnSetReminders') },
        { id: `med:no:${batch}`, title: t(language, 'btnNoThanks') },
      ],
    });
  }

  await shareVisit(user, person, visit);
  return replies;
}

/** The summary to the patient (if someone else recorded it) and the rest of the family. */
async function shareVisit(by: UserDoc, patient: UserDoc, visit: VisitDoc): Promise<void> {
  const others = await familyMembers(patient);
  const recipients = [...(patient.waId === by.waId ? [] : [patient]), ...others].filter(
    (p) => p.waId !== by.waId,
  );
  for (const person of recipients) {
    const lang = languageOf(person);
    const name = patient.name ?? '';
    const header = t(lang, 'doctorShared', { by: by.name ?? '', name });
    await notify(
      person,
      [
        {
          text: `${header}\n\n${visitCard(visit, name, lang, false)}`,
          buttons: listenButton(visit, lang),
        },
      ],
      { name: 'mehfil_update', summary: t(lang, 'doctorSharedLine', { name }) },
    );
  }
}
