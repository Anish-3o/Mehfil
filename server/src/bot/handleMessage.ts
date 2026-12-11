import { companionReply } from '../ai/companion';
import { isSarvamConfigured, synthesize, transcribe } from '../ai/sarvam';
import { env } from '../config/env';
import { t, type Language } from '../i18n/messages';
import { downloadMedia, sendAudio, sendText } from '../whatsapp/client';
import type { IncomingMessage } from '../whatsapp/parser';
import { claimMessage } from './dedupe';

/**
 * Stage 0: one friendly reply per message.
 * - Text → Claude replies with text.
 * - Voice note → Sarvam turns it into text → Claude replies → text + a voice note back.
 * Games, onboarding and families come in Stage 1.
 */
export async function handleMessage(msg: IncomingMessage): Promise<void> {
  if (!(await claimMessage(msg.id))) return; // already answered this one

  // Until onboarding (Stage 1) stores each person's choice, everyone gets the default.
  const language: Language = env.DEFAULT_LANGUAGE;

  if (msg.type === 'text' && msg.text?.trim()) {
    await sendText(msg.waId, await companionReply(msg.text, language));
    return;
  }

  if (msg.type === 'audio' && msg.mediaId) {
    await handleVoiceNote(msg.waId, msg.mediaId, language);
    return;
  }

  await sendText(msg.waId, t(language, 'unsupported'));
}

async function handleVoiceNote(to: string, mediaId: string, language: Language): Promise<void> {
  if (!isSarvamConfigured()) {
    await sendText(to, t(language, 'voiceNotSetUp'));
    return;
  }

  const { data, mimeType } = await downloadMedia(mediaId);
  const heard = await transcribe({ audio: data, mimeType, language });
  if (!heard) {
    await sendText(to, t(language, 'didntHear'));
    return;
  }

  const reply = await companionReply(heard, language);
  // Text first: it always arrives, even if making the voice note fails.
  await sendText(to, reply);
  await sendVoiceReply(to, reply, language);
}

/** Reads the reply aloud as an audio message. Never throws: the text is already sent. */
async function sendVoiceReply(to: string, text: string, language: Language): Promise<void> {
  try {
    // Sarvam returns MP3, which WhatsApp shows as an audio file. A true voice-note look
    // needs OGG/Opus; that can be added later if elders find the audio file confusing.
    await sendAudio(to, await synthesize(text, language), 'audio/mpeg');
  } catch (err) {
    console.error('Voice reply failed; the text reply was already sent:', err);
  }
}
