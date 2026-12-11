import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod/v4';
import { env } from '../config/env';
import type { Language } from '../i18n/messages';
import { getClaude, supportsFallbacks } from './claude';
import { ukhanaJudgePrompt } from './prompts';

const UkhanaVerdictSchema = z.object({
  is_ukhana: z.boolean(),
  score: z.number(),
  comment: z.string(),
});

export interface UkhanaVerdict {
  isUkhana: boolean;
  /** 1 to 10. */
  score: number;
  comment: string;
}

/** Claude judges an ukhana: is it one, how good (1–10), and a warm comment. Null if declined. */
export async function judgeUkhana(text: string, language: Language): Promise<UkhanaVerdict | null> {
  const model = env.CLAUDE_MODEL;
  const response = await getClaude().beta.messages.parse({
    model,
    max_tokens: 16000,
    // A quick, kind verdict on two lines of verse: low effort is plenty.
    output_config: { effort: 'low', format: betaZodOutputFormat(UkhanaVerdictSchema) },
    system: ukhanaJudgePrompt(language),
    messages: [{ role: 'user', content: text }],
    ...(supportsFallbacks(model)
      ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }
      : {}),
  });

  const out = response.parsed_output;
  if (response.stop_reason === 'refusal' || !out) return null;
  return {
    isUkhana: out.is_ukhana,
    score: Math.min(10, Math.max(1, Math.round(out.score))),
    comment: out.comment.trim(),
  };
}
