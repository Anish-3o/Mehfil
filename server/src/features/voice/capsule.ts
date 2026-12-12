import type { HydratedDocument, InferSchemaType } from 'mongoose';
import type { Reply } from '../../bot/reply';
import {
  inWindow,
  languageOf,
  notify,
  sendIfOpen,
  tally,
  type NotifyResult,
} from '../../bot/notify';
import { sendReplies } from '../../bot/reply';
import type { Birthday } from '../../domain/birthday';
import { nextBirthday, parseFutureDate, yearsAfter } from '../../domain/dates';
import { t, type Language } from '../../i18n/messages';
import { Capsule } from '../../models/Capsule';
import { User, type UserDoc } from '../../models/User';
import { istDay } from '../../utils/istDate';
import { formatDayKey } from '../family/birthday';
import { familyMembers } from '../family/members';
import {
  cancelButton,
  clearDraft,
  loadRecording,
  saveRecording,
  setDraft,
  type VoiceInput,
} from './common';

// Voice time capsule: a message for someone in the family, sealed until a day: their next
// birthday, 1, 5 or 10 years from now, or a date of your choice ("Open this on your wedding
// day"). They hear that a capsule is waiting, and on the day the morning job opens it. If
// their WhatsApp window is closed that morning, a template tells them it has opened and the
// message itself comes with their next message to Mehfil.

const WHEN = ['birthday', '1y', '5y', '10y', 'date'] as const;
type When = (typeof WHEN)[number];
const YEARS: Partial<Record<When, number>> = { '1y': 1, '5y': 5, '10y': 10 };

const short = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

/** "कॅप्सूल": whom is it for? */
export async function capsuleCommand(user: UserDoc, language: Language): Promise<Reply[]> {
  const family = await familyMembers(user);
  if (family.length === 0) return [{ text: t(language, 'capsuleNoFamily') }];
  return [
    {
      text: t(language, 'capsuleWho'),
      list: {
        button: t(language, 'capsuleWhoButton'),
        rows: family
          .slice(0, 10)
          .map((p) => ({ id: `cap:to:${p.waId}`, title: short(p.name ?? '', 24) })),
      },
    },
  ];
}

function whenList(person: UserDoc, language: Language): Reply {
  const options = WHEN.filter((w) => w !== 'birthday' || person.birthday?.month);
  return {
    text: t(language, 'capsuleWhen', { name: person.name ?? '' }),
    list: {
      button: t(language, 'capsuleWhenButton'),
      rows: options.map((w) => ({
        id: `cap:when:${w}`,
        title: t(language, `capsuleWhen_${w}`),
      })),
    },
  };
}

function recordAsk(person: UserDoc, deliverOn: string, language: Language): Reply {
  return {
    text: t(language, 'capsuleRecord', {
      name: person.name ?? '',
      date: formatDayKey(deliverOn, language),
    }),
    buttons: [cancelButton(language)],
    speak: true,
  };
}

const familyPerson = (user: UserDoc, waId?: string) =>
  waId && user.familyId
    ? User.findOne({ waId, familyId: user.familyId, step: 'done', _id: { $ne: user._id } })
    : Promise.resolve(null);

/** "cap:to:<waId>" or "cap:when:<option>". */
export async function capsuleButton(
  user: UserDoc,
  buttonId: string,
  language: Language,
): Promise<Reply[] | null> {
  if (buttonId.startsWith('cap:to:')) {
    const person = await familyPerson(user, buttonId.slice('cap:to:'.length));
    if (!person) return null;
    await setDraft(user, { kind: 'capsule', step: 'when', to: person.waId });
    return [whenList(person, language)];
  }
  if (!buttonId.startsWith('cap:when:')) return null;
  const when = buttonId.slice('cap:when:'.length) as When;
  const draft = user.draft;
  if (draft?.kind !== 'capsule' || !WHEN.includes(when)) return null;
  const person = await familyPerson(user, draft.to ?? undefined);
  if (!person) return null;

  if (when === 'date') {
    await setDraft(user, { kind: 'capsule', step: 'date', to: person.waId });
    return [
      { text: t(language, 'capsuleAskDate'), buttons: [cancelButton(language)], speak: true },
    ];
  }
  const today = istDay();
  const deliverOn =
    when === 'birthday' && person.birthday?.month
      ? nextBirthday(person.birthday as Birthday, today)
      : yearsAfter(today, YEARS[when] ?? 1);
  await setDraft(user, { kind: 'capsule', step: 'record', to: person.waId, deliverOn });
  return [recordAsk(person, deliverOn, language)];
}

/** The date (when chosen), then the message itself. */
export async function capsuleStep(
  user: UserDoc,
  input: VoiceInput,
  language: Language,
): Promise<Reply[]> {
  const draft = user.draft!;
  const person = await familyPerson(user, draft.to ?? undefined);
  if (!person) {
    await clearDraft(user);
    return [{ text: t(language, 'capsuleNoFamily') }];
  }
  if (draft.step === 'when') return [whenList(person, language)];
  if (draft.step === 'date') {
    const deliverOn = parseFutureDate(input.text, istDay());
    if (!deliverOn) {
      return [
        { text: t(language, 'capsuleBadDate'), buttons: [cancelButton(language)], speak: true },
      ];
    }
    await setDraft(user, { kind: 'capsule', step: 'record', to: person.waId, deliverOn });
    return [recordAsk(person, deliverOn, language)];
  }

  // step 'record': seal it.
  const deliverOn = draft.deliverOn!;
  await clearDraft(user);
  await Capsule.create({
    from: user.waId,
    fromName: user.name,
    to: person.waId,
    familyId: user.familyId,
    deliverOn,
    text: input.text.slice(0, 4000),
    recordingId: await saveRecording(user.waId, input.voice),
  });
  const lang = languageOf(person);
  const waiting = t(lang, 'capsuleWaiting', {
    name: user.name ?? '',
    date: formatDayKey(deliverOn, lang),
  });
  await notify(person, [{ text: waiting }], { name: 'mehfil_update', summary: waiting });
  return [
    {
      text: t(language, 'capsuleSealed', {
        name: person.name ?? '',
        date: formatDayKey(deliverOn, language),
      }),
      speak: true,
    },
  ];
}

type CapsuleDoc = HydratedDocument<InferSchemaType<typeof Capsule.schema>>;

/** Opens one capsule for its recipient (whose window must be open), and tells the sender. */
async function openCapsule(capsule: CapsuleDoc, recipient: UserDoc): Promise<void> {
  const lang = languageOf(recipient);
  const sender = await User.findOne({
    waId: capsule.from,
    familyId: recipient.familyId,
    step: 'done',
  });
  const name = sender?.name ?? capsule.fromName ?? '';
  await sendReplies(
    recipient.waId,
    [
      {
        text: t(lang, 'capsuleOpen', {
          name,
          recorded: formatDayKey(istDay(capsule.createdAt.getTime()).key, lang),
          text: capsule.text ?? '',
        }).trim(),
        buttons: sender
          ? [{ id: `relay:${sender.waId}`, title: t(lang, 'btnReplyTo') }]
          : undefined,
        audio: await loadRecording(capsule.recordingId),
      },
    ],
    null,
  );
  capsule.deliveredAt = new Date();
  await capsule.save();
  if (sender) {
    await sendIfOpen(sender, [
      { text: t(languageOf(sender), 'capsuleDelivered', { name: recipient.name ?? '' }) },
    ]);
  }
}

const dueFilter = (todayKey: string) => ({
  deliverOn: { $lte: todayKey },
  deliveredAt: { $exists: false },
});

/** Called for each incoming message: opens capsules that were waiting for this person. */
export async function openWaitingCapsules(user: UserDoc): Promise<void> {
  if (user.step !== 'done') return;
  try {
    const due = await Capsule.find({ to: user.waId, ...dueFilter(istDay().key) });
    for (const capsule of due) await openCapsule(capsule, user);
  } catch (err) {
    console.error(`Could not open time capsules for ${user.waId}:`, err);
  }
}

/** Part of the morning job: open today's capsules. */
export async function runCapsules(now = Date.now()) {
  const due = await Capsule.find(dueFilter(istDay(now).key));
  let opened = 0;
  const results: NotifyResult[] = [];
  for (const capsule of due) {
    const recipient = await User.findOne({ waId: capsule.to, step: 'done' });
    if (!recipient) continue;
    if (inWindow(recipient, now)) {
      await openCapsule(capsule, recipient);
      opened++;
      continue;
    }
    if (capsule.announcedAt) continue; // already told; it opens when they next write
    const lang = languageOf(recipient);
    const result = await notify(recipient, [], {
      name: 'mehfil_update',
      summary: t(lang, 'capsuleOpenedSummary', { name: capsule.fromName ?? '' }),
    });
    results.push(result);
    if (result === 'templated') {
      capsule.announcedAt = new Date(now);
      await capsule.save();
    }
  }
  return { due: due.length, opened, ...tally(results) };
}
