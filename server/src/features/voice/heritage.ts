import type { Reply } from '../../bot/reply';
import { t, type Language, type MessageKey } from '../../i18n/messages';
import { Keepsake } from '../../models/Keepsake';
import type { UserDoc } from '../../models/User';
import {
  cancelButton,
  clearDraft,
  KIND_NAME,
  saveRecording,
  setDraft,
  shareKeepsake,
  titleFrom,
  type VoiceInput,
} from './common';

// Heritage recordings: Ovi (जात्यावरच्या ओव्या, grinding-stone songs), Abhang, Kathakathan
// (stories) and poems. The elder sings or tells it as a voice note (or types the words),
// it is kept in the family treasure, and the family hears it with a ❤️ button.

export const HERITAGE = ['ovi', 'abhang', 'story', 'poem'] as const;
export type HeritageKind = (typeof HERITAGE)[number];

const ASK: Record<HeritageKind, MessageKey> = {
  ovi: 'heritageAskOvi',
  abhang: 'heritageAskAbhang',
  story: 'heritageAskStory',
  poem: 'heritageAskPoem',
};

export async function startHeritage(
  user: UserDoc,
  kind: HeritageKind,
  language: Language,
): Promise<Reply[]> {
  await setDraft(user, { kind: 'heritage', category: kind });
  return [{ text: t(language, ASK[kind]), buttons: [cancelButton(language)], speak: true }];
}

export async function finishHeritage(
  user: UserDoc,
  input: VoiceInput,
  language: Language,
): Promise<Reply[]> {
  const kind = user.draft!.category as HeritageKind;
  await clearDraft(user);
  const keepsake = await Keepsake.create({
    waId: user.waId,
    familyId: user.familyId,
    kind,
    title: titleFrom(input.text, kind, language),
    text: input.text.slice(0, 4000),
    recordingId: await saveRecording(user.waId, input.voice),
  });
  const shared = await shareKeepsake(user, keepsake);
  return [
    {
      text: t(language, shared ? 'heritageShared' : 'heritageSaved', {
        kind: t(language, KIND_NAME[kind]),
      }),
      speak: true,
    },
  ];
}
