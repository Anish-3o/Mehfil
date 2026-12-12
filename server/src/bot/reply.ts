import { isSarvamConfigured, synthesize } from '../ai/sarvam';
import type { Language } from '../i18n/messages';
import { sendAudio, sendButtons, sendImage, sendList, sendText } from '../whatsapp/client';

/** One message the bot wants to send. */
export interface Reply {
  text: string;
  /** Up to 3 tap buttons. */
  buttons?: { id: string; title: string }[];
  /** A menu opened by a button (up to 10 rows). */
  list?: { button: string; rows: { id: string; title: string; description?: string }[] };
  /** Also read this message aloud when the person spoke to us by voice. */
  speak?: boolean;
  /** Always read this message aloud, in this language (a yoga session to follow by ear). */
  readAloud?: Language;
  /** A recording to send after the text (a family member's voice message, passed on). */
  audio?: { data: Buffer; mimeType: string };
  /** A photo to send before the text (a dish cooked from a family recipe). */
  image?: { data: Buffer; mimeType: string };
}

/**
 * Sends replies in order. If an interactive message (buttons, list) is rejected, the plain
 * text is sent instead, so the person always gets the words.
 */
export async function sendReplies(
  to: string,
  replies: Reply[],
  voice: { language: Language } | null,
): Promise<void> {
  for (const reply of replies) {
    if (reply.image) await sendImage(to, reply.image.data, reply.image.mimeType);
    await sendOne(to, reply);
    if (reply.audio) {
      await sendAudio(to, reply.audio.data, reply.audio.mimeType);
    } else if (reply.readAloud && isSarvamConfigured()) {
      await sendVoice(to, reply.text, reply.readAloud);
    } else if (voice && reply.speak && isSarvamConfigured()) {
      await sendVoice(to, reply.text, voice.language);
    }
  }
}

async function sendOne(to: string, reply: Reply): Promise<void> {
  try {
    if (reply.list) {
      await sendList(to, reply.text, reply.list.button, reply.list.rows);
      return;
    }
    if (reply.buttons?.length) {
      await sendButtons(to, reply.text, reply.buttons);
      return;
    }
  } catch (err) {
    console.error('Interactive message failed; sending plain text instead:', err);
  }
  await sendText(to, reply.text);
}

/** Reads text aloud as an audio message. Never throws: the text is already sent. */
async function sendVoice(to: string, text: string, language: Language): Promise<void> {
  // Emoji would be read out or garbled, so the speech model gets the words only.
  const spoken = text.replace(/\p{Extended_Pictographic}/gu, '').trim();
  if (!spoken) return;
  try {
    // Sarvam returns MP3, which WhatsApp shows as an audio file (see README, Known limits).
    await sendAudio(to, await synthesize(spoken, language), 'audio/mpeg');
  } catch (err) {
    console.error('Voice reply failed; the text reply was already sent:', err);
  }
}
