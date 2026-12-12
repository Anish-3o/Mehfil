import { isValidObjectId } from 'mongoose';
import type { Reply } from '../../bot/reply';
import { languageOf, notify } from '../../bot/notify';
import { t, type Language } from '../../i18n/messages';
import { Keepsake } from '../../models/Keepsake';
import { User, type UserDoc } from '../../models/User';
import { familyMembers } from '../family/members';
import {
  cancelButton,
  clearDraft,
  heartButton,
  saveRecording,
  setDraft,
  type VoiceInput,
} from './common';

// Ask Aaji / Ask Ajoba: a family member asks an elder for advice ("How did you handle exam
// fear?"). The elder gets the question with a "🎤 Answer" button and answers by voice. The
// answer goes back to the person who asked, and is kept in the family treasure.
// Elders who send "सल्ला" see the questions still waiting for them.

const MAX_WAITING = 9; // rows in the list of waiting questions (WhatsApp allows 10)
const short = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

const answerButton = (id: string, language: Language) => ({
  id: `answer:${id}`,
  title: t(language, 'btnAnswer'),
});

async function startAsk(user: UserDoc, elder: UserDoc, language: Language): Promise<Reply[]> {
  await setDraft(user, { kind: 'ask', to: elder.waId });
  return [
    {
      text: t(language, 'askWhat', { name: elder.name ?? '' }),
      buttons: [cancelButton(language)],
      speak: true,
    },
  ];
}

/** "सल्ला": family members choose whom to ask; elders see the questions waiting for them. */
export async function askCommand(user: UserDoc, language: Language): Promise<Reply[]> {
  if (user.role === 'elder') {
    const waiting = await Keepsake.find({
      waId: user.waId,
      kind: 'advice',
      answeredAt: { $exists: false },
    })
      .sort({ createdAt: 1 })
      .limit(MAX_WAITING);
    if (waiting.length === 0) return [{ text: t(language, 'askForElder') }];
    const askers = await User.find({ waId: { $in: waiting.map((k) => k.askedBy) } });
    const nameOf = new Map(askers.map((a) => [a.waId, a.name ?? '']));
    return [
      {
        text: t(language, 'askWaiting', { count: waiting.length }),
        list: {
          button: t(language, 'btnAnswer'),
          rows: waiting.map((k) => ({
            id: `answer:${k.id}`,
            title: short(nameOf.get(k.askedBy ?? '') ?? '', 24),
            description: short(k.title, 72),
          })),
        },
      },
    ];
  }
  const elders = await familyMembers(user, 'elder');
  if (elders.length === 0) return [{ text: t(language, 'askNoElder') }];
  if (elders.length === 1) return startAsk(user, elders[0], language);
  return [
    {
      text: t(language, 'askWhom'),
      buttons: elders
        .slice(0, 3)
        .map((e) => ({ id: `ask:${e.waId}`, title: short(e.name ?? '', 20) })),
    },
  ];
}

/** "ask:<elderWaId>". */
export async function askButton(
  user: UserDoc,
  elderWaId: string,
  language: Language,
): Promise<Reply[] | null> {
  if (!user.familyId) return null;
  const elder = await User.findOne({
    waId: elderWaId,
    familyId: user.familyId,
    role: 'elder',
    step: 'done',
  });
  return elder ? startAsk(user, elder, language) : null;
}

/** The question: saved, and sent to the elder with an "Answer" button. */
export async function finishAsk(
  user: UserDoc,
  input: VoiceInput,
  language: Language,
): Promise<Reply[]> {
  const elderWaId = user.draft!.to!;
  const question = input.text.trim();
  if (!question) return [{ text: t(language, 'didntHear'), buttons: [cancelButton(language)] }];
  await clearDraft(user);
  const elder = await User.findOne({ waId: elderWaId, familyId: user.familyId, step: 'done' });
  if (!elder) return [{ text: t(language, 'askNoElder') }];

  const asked = await Keepsake.create({
    waId: elder.waId,
    familyId: user.familyId,
    kind: 'advice',
    title: question.slice(0, 200),
    askedBy: user.waId,
  });
  const lang = languageOf(elder);
  const result = await notify(
    elder,
    [
      {
        text: t(lang, 'askReceived', { name: user.name ?? '', question }),
        buttons: [answerButton(asked.id, lang)],
        audio: input.voice,
        speak: true,
      },
    ],
    { name: 'mehfil_update', summary: t(lang, 'askSummary', { name: user.name ?? '', question }) },
  );
  const reached = result === 'sent' || result === 'templated';
  return [{ text: t(language, reached ? 'askSent' : 'askQueued', { name: elder.name ?? '' }) }];
}

/** "answer:<id>": the elder's next message is the answer. */
export async function answerButtonTapped(
  user: UserDoc,
  keepsakeId: string,
  language: Language,
): Promise<Reply[] | null> {
  if (!isValidObjectId(keepsakeId)) return null;
  const asked = await Keepsake.findOne({ _id: keepsakeId, waId: user.waId, kind: 'advice' });
  if (!asked) return null;
  if (asked.answeredAt) return [{ text: t(language, 'answerAlready') }];
  const asker = await User.findOne({ waId: asked.askedBy });
  await setDraft(user, { kind: 'answer', keepsakeId });
  return [
    {
      text: t(language, 'answerGo', { name: asker?.name ?? '', question: asked.title }),
      buttons: [cancelButton(language)],
      speak: true,
    },
  ];
}

/** The elder's answer: kept, and sent to the person who asked. */
export async function finishAnswer(
  user: UserDoc,
  input: VoiceInput,
  language: Language,
): Promise<Reply[]> {
  const keepsakeId = user.draft!.keepsakeId!;
  await clearDraft(user);
  const asked = await Keepsake.findOneAndUpdate(
    { _id: keepsakeId, waId: user.waId, answeredAt: { $exists: false } },
    {
      text: input.text.slice(0, 4000),
      recordingId: await saveRecording(user.waId, input.voice),
      answeredAt: new Date(),
    },
    { new: true },
  );
  if (!asked) return [{ text: t(language, 'answerAlready') }];

  const asker = await User.findOne({ waId: asked.askedBy, familyId: user.familyId, step: 'done' });
  if (asker) {
    const lang = languageOf(asker);
    await notify(
      asker,
      [
        {
          text: t(lang, 'answerReceived', {
            name: user.name ?? '',
            question: asked.title,
            answer: input.text,
          }).trim(),
          buttons: [
            { id: `relay:${user.waId}`, title: t(lang, 'btnReplyTo') },
            heartButton(asked.id, lang),
          ],
          audio: input.voice,
        },
      ],
      { name: 'mehfil_update', summary: t(lang, 'answerSummary', { name: user.name ?? '' }) },
    );
  }
  return [{ text: t(language, 'answerThanksElder', { name: asker?.name ?? '' }), speak: true }];
}
