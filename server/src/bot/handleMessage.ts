import { isSarvamConfigured, transcribe } from '../ai/sarvam';
import { env } from '../config/env';
import { welcomeBack } from '../features/family/inactivity';
import { recordActivity } from '../features/pilot/activity';
import { draftWantsPhoto, draftWantsVoice } from '../features/voice';
import { openWaitingCapsules } from '../features/voice/capsule';
import { t, type Language } from '../i18n/messages';
import { User } from '../models/User';
import { downloadMedia, sendText } from '../whatsapp/client';
import type { IncomingMessage } from '../whatsapp/parser';
import { claimMessage } from './dedupe';
import { sendReplies } from './reply';
import { route } from './router';

/**
 * One incoming WhatsApp message: ignore repeats, find (or create) the person, turn a voice
 * note into text, decide the replies, and send them. When someone speaks to us, replies
 * marked `speak` are also sent back as audio.
 */
export async function handleMessage(msg: IncomingMessage): Promise<void> {
  if (!(await claimMessage(msg.id))) return; // already answered this one

  // Upsert: safe even if two first messages from a new person arrive at the same moment.
  // lastInboundAt opens WhatsApp's 24-hour window for messages the bot starts (bot/notify.ts).
  const user = await User.findOneAndUpdate(
    { waId: msg.waId },
    { $setOnInsert: { waId: msg.waId }, $set: { lastInboundAt: new Date() } },
    { upsert: true, new: true },
  );
  const language: Language = (user.language as Language | undefined) ?? env.DEFAULT_LANGUAGE;
  // For the pilot report: who wrote today (counts only, no content).
  await recordActivity(user, msg.type === 'audio');
  // An elder whose family was told "no message for days" is back: tell them too.
  if (user.role === 'elder' && user.inactivityLevel > 0) await welcomeBack(user);

  let text = msg.text;
  let voice: { data: Buffer; mimeType: string } | undefined;
  let photo: { data: Buffer; mimeType: string } | undefined;
  // A recording being kept (an Ovi, a recipe, an answer) is worth keeping even when
  // speech-to-text is off or cannot follow it (singing often defeats it).
  const keepRecording = draftWantsVoice(user);
  if (msg.type === 'audio' && msg.mediaId) {
    if (!isSarvamConfigured() && !keepRecording) {
      await sendText(msg.waId, t(language, 'voiceNotSetUp'));
      return;
    }
    voice = await downloadMedia(msg.mediaId);
    text = isSarvamConfigured()
      ? await transcribe({ audio: voice.data, mimeType: voice.mimeType, language })
      : '';
    if (!text && !keepRecording) {
      await sendText(msg.waId, t(language, 'didntHear'));
      return;
    }
  } else if (msg.type === 'image' && msg.mediaId && draftWantsPhoto(user)) {
    // Photos are only taken when a draft wants one (a cooked dish, a prescription, a scam check).
    photo = await downloadMedia(msg.mediaId);
    text = '';
  } else if (msg.type !== 'text') {
    await sendText(msg.waId, t(language, 'unsupported'));
    return;
  }

  // A time capsule that opened while this person was away arrives now.
  await openWaitingCapsules(user);

  const replies = await route(user, {
    text,
    buttonId: msg.buttonId,
    voice,
    photo,
    forwarded: msg.forwarded,
  });
  // The language may have just been chosen or changed; speak in the new one.
  const replyLanguage: Language = (user.language as Language | undefined) ?? language;
  await sendReplies(msg.waId, replies, voice ? { language: replyLanguage } : null);
}
