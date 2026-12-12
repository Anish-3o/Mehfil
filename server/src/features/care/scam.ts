import { checkScam, type ScamVerdict } from '../../ai/care';
import { isClaudeConfigured } from '../../ai/claude';
import type { Reply } from '../../bot/reply';
import { looksRisky } from '../../domain/scam';
import { t, type Language, type MessageKey } from '../../i18n/messages';
import type { UserDoc } from '../../models/User';
import { cancelButton, clearDraft, setDraft, type Media, type VoiceInput } from '../voice/common';

// Scam check: "खरं की फसवं?" then forward the message (or a screenshot), and Mehfil says
// whether it looks like a fraud. A forwarded message with a link or words about money, OTPs
// or the police is checked without asking. Without the AI, the warning signs alone decide.

const VERDICT_KEY: Record<ScamVerdict['verdict'] | 'unsure', MessageKey> = {
  scam: 'scamFake',
  suspicious: 'scamSuspicious',
  safe: 'scamSafe',
  unsure: 'scamUnsure',
};

/** "खरं की फसवं?": the next message is the one to check. */
export async function scamCommand(user: UserDoc, language: Language): Promise<Reply[]> {
  await setDraft(user, { kind: 'scam' });
  return [{ text: t(language, 'scamAsk'), buttons: [cancelButton(language)], speak: true }];
}

/** The message sent after "खरं की फसवं?". */
export async function finishScamCheck(
  user: UserDoc,
  input: VoiceInput,
  language: Language,
): Promise<Reply[]> {
  await clearDraft(user);
  return checkMessage({ text: input.text, photo: input.photo }, language);
}

/** A forwarded message that looks risky, sent without asking: check it anyway. */
export async function autoScamCheck(text: string, language: Language): Promise<Reply[]> {
  const [answer] = await checkMessage({ text }, language);
  return [{ ...answer, text: `${t(language, 'scamAuto')}\n\n${answer.text}` }];
}

/** True for a forwarded message worth checking without being asked. */
export const shouldAutoCheck = (text: string, forwarded?: boolean) =>
  Boolean(forwarded) && looksRisky(text);

async function verdictFor(
  message: { text?: string; photo?: Media },
  language: Language,
): Promise<ScamVerdict | 'no_text' | null> {
  if (isClaudeConfigured()) {
    try {
      const verdict = await checkScam(message, language);
      if (verdict) return verdict;
    } catch (err) {
      console.error('Scam check failed; using the warning signs instead:', err);
    }
  }
  if (!message.text?.trim()) return 'no_text';
  // Without the AI: warning signs make it suspicious; none means "can't be sure", never "safe".
  return looksRisky(message.text)
    ? { verdict: 'suspicious', reasons: [t(language, 'scamSignsFound')], advice: '' }
    : null;
}

async function checkMessage(
  message: { text?: string; photo?: Media },
  language: Language,
): Promise<Reply[]> {
  const verdict = await verdictFor(message, language);
  if (verdict === 'no_text') return [{ text: t(language, 'scamNeedText') }];
  const parts = [t(language, VERDICT_KEY[verdict?.verdict ?? 'unsure'])];
  if (verdict?.reasons.length) parts.push(verdict.reasons.map((r) => `• ${r}`).join('\n'));
  if (verdict?.advice) parts.push(verdict.advice);
  parts.push(t(language, 'scamSafety'));
  return [{ text: parts.join('\n\n'), speak: true }];
}
