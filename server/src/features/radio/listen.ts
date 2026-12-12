import type { Reply } from '../../bot/reply';
import { t, type Language } from '../../i18n/messages';
import { Dedication } from '../../models/Dedication';
import { RadioShow } from '../../models/RadioShow';
import type { UserDoc } from '../../models/User';
import { familyMembers } from '../family/members';
import {
  cancelButton,
  clearDraft,
  saveRecording,
  setDraft,
  type VoiceInput,
} from '../voice/common';
import { showReply } from './show';

// What people do with Mehfil Radio in the chat: "रेडिओ" plays the family's latest show, and
// "फर्माईश" records a dedication for the next one.

/** "रेडिओ": the latest show, or how the radio works. */
export async function radioCommand(user: UserDoc, language: Language): Promise<Reply[]> {
  const show = user.familyId
    ? await RadioShow.findOne({ familyId: user.familyId, status: 'ready' }).sort({ createdAt: -1 })
    : null;
  if (!show) return [{ text: t(language, 'radioNone') }];
  return [await showReply(show, language)];
}

/** "फर्माईश": the next message is a dedication for Sunday's show. */
export async function dedicationCommand(user: UserDoc, language: Language): Promise<Reply[]> {
  if ((await familyMembers(user)).length === 0) return [{ text: t(language, 'radioNoFamily') }];
  await setDraft(user, { kind: 'dedication' });
  return [{ text: t(language, 'dedicationAsk'), buttons: [cancelButton(language)], speak: true }];
}

export async function finishDedication(
  user: UserDoc,
  input: VoiceInput,
  language: Language,
): Promise<Reply[]> {
  await clearDraft(user);
  await Dedication.create({
    waId: user.waId,
    familyId: user.familyId,
    text: input.text.slice(0, 1000),
    recordingId: await saveRecording(user.waId, input.voice),
  });
  return [{ text: t(language, 'dedicationSaved'), speak: true }];
}
