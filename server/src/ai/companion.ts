import { env } from '../config/env';
import { t, type Language } from '../i18n/messages';
import { getClaude, supportsFallbacks } from './claude';
import { companionSystemPrompt } from './prompts';

/**
 * Mehfil's friendly reply to one message.
 * Stage 0 is single-turn: no memory of earlier messages yet (that comes with Stage 1).
 */
export async function companionReply(userText: string, language: Language): Promise<string> {
  const model = env.CLAUDE_MODEL;
  const response = await getClaude().beta.messages.create({
    model,
    // Replies are short (the prompt asks for under 60 words), but thinking also counts
    // against max_tokens, so leave plenty of room rather than risk a cut-off reply.
    max_tokens: 16000,
    // A short, friendly chat reply needs little reasoning: low effort keeps it fast and cheap.
    output_config: { effort: 'low' },
    system: companionSystemPrompt(language),
    messages: [{ role: 'user', content: userText }],
    // If the model declines for safety reasons, the API retries on a suitable model.
    ...(supportsFallbacks(model)
      ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }
      : {}),
  });

  if (response.stop_reason === 'refusal') return t(language, 'declined');

  const text = response.content
    .flatMap((block) => (block.type === 'text' ? [block.text] : []))
    .join('')
    .trim();
  return text || t(language, 'error');
}
