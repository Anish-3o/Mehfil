import type Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod/v4';
import { env } from '../config/env';
import { t, type Language } from '../i18n/messages';
import type { Mood } from '../models/MoodNote';
import { getClaude, supportsFallbacks } from './claude';
import { companionSystemPrompt, type PersonInfo } from './prompts';

// The reply and the quiet mood check come back together as JSON (structured output),
// so the mood check costs no extra AI call and always has a valid shape.
const ChatResultSchema = z.object({
  reply: z.string(),
  mood: z.enum(['good', 'okay', 'low', 'unknown']),
  concern: z.boolean(),
  note: z.string(),
});

export interface Turn {
  role: 'user' | 'assistant';
  text: string;
}

export interface CompanionResult {
  reply: string;
  /** null when the mood could not be told (or the AI did not answer). */
  mood: Mood | null;
  concern: boolean;
  note: string;
}

/** Mehfil's friendly reply to the latest message, using the recent conversation. */
export async function companionReply(args: {
  language: Language;
  person: PersonInfo;
  history: Turn[];
  text: string;
}): Promise<CompanionResult> {
  const model = env.CLAUDE_MODEL;
  const response = await getClaude().beta.messages.parse({
    model,
    // Replies are short (the prompt asks for under 60 words), but thinking also counts
    // against max_tokens, so leave plenty of room rather than risk a cut-off reply.
    max_tokens: 16000,
    // A short, friendly chat reply needs little reasoning: low effort keeps it fast and cheap.
    output_config: { effort: 'low', format: betaZodOutputFormat(ChatResultSchema) },
    system: companionSystemPrompt(args.language, args.person),
    messages: toMessages(args.history, args.text),
    // If the model declines for safety reasons, the API retries on a suitable model.
    ...(supportsFallbacks(model)
      ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }
      : {}),
  });

  if (response.stop_reason === 'refusal') {
    return { reply: t(args.language, 'declined'), mood: null, concern: false, note: '' };
  }
  const out = response.parsed_output;
  if (!out?.reply.trim()) {
    return { reply: t(args.language, 'error'), mood: null, concern: false, note: '' };
  }
  return {
    reply: out.reply.trim(),
    mood: out.mood === 'unknown' ? null : out.mood,
    concern: out.concern,
    note: out.note.trim(),
  };
}

/** The conversation for the API: it must start with the person's message, not ours. */
function toMessages(history: Turn[], text: string): Anthropic.Beta.BetaMessageParam[] {
  const firstUser = history.findIndex((turn) => turn.role === 'user');
  const turns = firstUser === -1 ? [] : history.slice(firstUser);
  return [
    ...turns.map((turn) => ({ role: turn.role, content: turn.text })),
    { role: 'user' as const, content: text },
  ];
}
