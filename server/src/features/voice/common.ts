import { isValidObjectId, type HydratedDocument, type InferSchemaType, type Types } from 'mongoose';
import type { Reply } from '../../bot/reply';
import { languageOf, notify, sendIfOpen } from '../../bot/notify';
import { t, type Language, type MessageKey } from '../../i18n/messages';
import { Keepsake, type KeepsakeKind } from '../../models/Keepsake';
import { MAX_RECORDING_BYTES, Recording } from '../../models/Recording';
import { User, type UserDoc } from '../../models/User';
import { istDay } from '../../utils/istDate';
import { formatDayKey } from '../family/birthday';
import { familyMembers } from '../family/members';

// What the voice features (Stage 4) share: the "next message" draft, keeping recordings,
// sharing a keepsake with the family, ❤️, and the family treasure (खजिना).

export type Media = { data: Buffer; mimeType: string };
/** A message given to a voice feature: words (typed, or a voice note's transcript, which
 *  may be empty for singing), the recording, or a photo. */
export interface VoiceInput {
  text: string;
  voice?: Media;
  photo?: Media;
}

export type DraftKind =
  | 'heritage'
  | 'recipe'
  | 'ask'
  | 'answer'
  | 'capsule'
  | 'cooked'
  | 'dedication'
  | 'medicine'
  | 'prescription'
  | 'scam'
  | 'walk'
  | 'visit';
export interface Draft {
  kind: DraftKind;
  step?: string;
  category?: string;
  title?: string;
  to?: string;
  keepsakeId?: string;
  deliverOn?: string;
}

// The next message must come within 30 minutes (singing an Ovi can take a few tries).
const DRAFT_MS = 30 * 60 * 1000;

export function draftActive(user: UserDoc, now = Date.now()): boolean {
  return Boolean(user.draft?.kind && user.draft.until && user.draft.until.getTime() > now);
}

export async function setDraft(user: UserDoc, draft: Draft): Promise<void> {
  user.set('draft', { ...draft, until: new Date(Date.now() + DRAFT_MS) });
  await user.save();
}

export async function clearDraft(user: UserDoc): Promise<void> {
  user.set('draft', undefined);
  await user.save();
}

export const cancelButton = (language: Language) => ({
  id: 'draft:cancel',
  title: t(language, 'btnCancel'),
});

/** Keeps a recording; undefined if there is none, or it is too big to keep. */
export async function saveRecording(
  waId: string,
  voice?: Media,
): Promise<Types.ObjectId | undefined> {
  if (!voice || voice.data.length > MAX_RECORDING_BYTES) return undefined;
  const saved = await Recording.create({ waId, data: voice.data, mimeType: voice.mimeType });
  return saved._id;
}

export async function loadRecording(id?: Types.ObjectId | null): Promise<Media | undefined> {
  if (!id) return undefined;
  const rec = await Recording.findById(id);
  return rec ? { data: Buffer.from(rec.data), mimeType: rec.mimeType } : undefined;
}

export const KIND_ICON: Record<KeepsakeKind, string> = {
  ovi: '🌾',
  abhang: '🙏',
  story: '📖',
  poem: '✍️',
  recipe: '🍲',
  advice: '💬',
};
export const KIND_NAME: Record<KeepsakeKind, MessageKey> = {
  ovi: 'kindOvi',
  abhang: 'kindAbhang',
  story: 'kindStory',
  poem: 'kindPoem',
  recipe: 'kindRecipe',
  advice: 'kindAdvice',
};

/** A short title: the first words of what was said, or the kind and today's date. */
export function titleFrom(text: string, kind: KeepsakeKind, language: Language): string {
  const words = text.trim().split(/\s+/).filter(Boolean).slice(0, 6).join(' ');
  if (words) return words.length > 60 ? `${words.slice(0, 59)}…` : words;
  return `${t(language, KIND_NAME[kind])} · ${formatDayKey(istDay().key, language)}`;
}

export const heartButton = (id: string, language: Language) => ({
  id: `heart:${id}`,
  title: t(language, 'btnHeart'),
});

type KeepsakeDoc = HydratedDocument<InferSchemaType<typeof Keepsake.schema>>;

/** The keepsake as a message: what it is, who said it, the words, and the recording. */
async function keepsakeReply(
  keepsake: KeepsakeDoc,
  authorName: string,
  language: Language,
  buttons: { id: string; title: string }[],
): Promise<Reply> {
  const kind = keepsake.kind as KeepsakeKind;
  return {
    text: t(language, 'keepsakeShow', {
      icon: KIND_ICON[kind],
      kind: t(language, KIND_NAME[kind]),
      name: authorName,
      title: keepsake.title,
      text: keepsake.text ?? '',
    }).trim(),
    buttons,
    audio: await loadRecording(keepsake.recordingId),
  };
}

/** Shares a new keepsake with the rest of the family (with ❤️ and any extra buttons). */
export async function shareKeepsake(
  author: UserDoc,
  keepsake: KeepsakeDoc,
  extra: (language: Language) => { id: string; title: string }[] = () => [],
): Promise<number> {
  const family = await familyMembers(author);
  const name = author.name ?? '';
  const kind = keepsake.kind as KeepsakeKind;
  for (const member of family) {
    const lang = languageOf(member);
    await notify(
      member,
      [await keepsakeReply(keepsake, name, lang, [...extra(lang), heartButton(keepsake.id, lang)])],
      {
        name: 'mehfil_update',
        summary: t(lang, 'keepsakeSummary', {
          name,
          kind: t(lang, KIND_NAME[kind]),
          title: keepsake.title,
        }),
      },
    );
  }
  return family.length;
}

/** "खजिना": the family's latest keepsakes; tap one to hear it again. */
export async function treasureCommand(user: UserDoc, language: Language): Promise<Reply[]> {
  const items = user.familyId
    ? await Keepsake.find({ familyId: user.familyId, text: { $exists: true } })
        .sort({ createdAt: -1 })
        .limit(10)
    : [];
  if (items.length === 0) return [{ text: t(language, 'treasureEmpty') }];
  const authors = await User.find({ waId: { $in: items.map((k) => k.waId) } });
  const nameOf = new Map(authors.map((a) => [a.waId, a.name ?? '']));
  const rows = items.map((k) => {
    const title = `${KIND_ICON[k.kind as KeepsakeKind]} ${k.title}`;
    return {
      id: `arch:${k.id}`,
      title: title.length > 24 ? `${title.slice(0, 23)}…` : title,
      description: `${nameOf.get(k.waId) ?? ''} · ${formatDayKey(istDay(k.createdAt.getTime()).key, language)}`,
    };
  });
  return [
    {
      text: t(language, 'treasureBody'),
      list: { button: t(language, 'treasureButton'), rows },
    },
  ];
}

const familyKeepsake = (user: UserDoc, id: string) =>
  isValidObjectId(id) && user.familyId
    ? Keepsake.findOne({ _id: id, familyId: user.familyId })
    : Promise.resolve(null);

/** "arch:<id>" (play again from the treasure) or "heart:<id>" (❤️). */
export async function keepsakeButton(
  user: UserDoc,
  buttonId: string,
  language: Language,
): Promise<Reply[] | null> {
  if (buttonId.startsWith('arch:')) {
    const keepsake = await familyKeepsake(user, buttonId.slice('arch:'.length));
    if (!keepsake) return null;
    const author = await User.findOne({ waId: keepsake.waId });
    const buttons = keepsake.waId === user.waId ? [] : [heartButton(keepsake.id, language)];
    return [await keepsakeReply(keepsake, author?.name ?? '', language, buttons)];
  }
  if (buttonId.startsWith('heart:')) {
    const keepsake = await familyKeepsake(user, buttonId.slice('heart:'.length));
    if (!keepsake) return null;
    if (keepsake.waId === user.waId) return [{ text: t(language, 'heartOwn') }];
    const added = await Keepsake.updateOne(
      { _id: keepsake._id, hearts: { $ne: user.waId } },
      { $addToSet: { hearts: user.waId } },
    );
    const author = await User.findOne({ waId: keepsake.waId });
    // The first ❤️ from someone is news for the elder; tapping again is not.
    if (author && added.modifiedCount > 0) {
      const lang = languageOf(author);
      await sendIfOpen(author, [
        {
          text: t(lang, 'heartReceived', {
            name: user.name ?? '',
            kind: t(lang, KIND_NAME[keepsake.kind as KeepsakeKind]),
            title: keepsake.title,
          }),
        },
      ]);
    }
    return [{ text: t(language, 'heartSent', { name: author?.name ?? '' }) }];
  }
  return null;
}
