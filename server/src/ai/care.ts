import type Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod/v4';
import { env } from '../config/env';
import { FOOD, normalizeMedicines, SLOTS, type MedicineInfo } from '../domain/medicines';
import type { Language } from '../i18n/messages';
import { getClaude, supportsFallbacks } from './claude';
import { prescriptionPrompt, scamCheckPrompt, visitSummaryPrompt } from './prompts';

// Claude for the care features: reading a prescription photo, summarising a doctor visit, and
// checking a message for a scam. Each returns null if Claude declines.

type Media = { data: Buffer; mimeType: string };

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const;
type ImageType = (typeof IMAGE_TYPES)[number];

/** The photo as an image block. WhatsApp photos are JPEG; anything unknown is sent as JPEG. */
function imageBlock(photo: Media): Anthropic.Beta.BetaImageBlockParam {
  const type = photo.mimeType.split(';')[0].trim().toLowerCase();
  return {
    type: 'image',
    source: {
      type: 'base64',
      media_type: (IMAGE_TYPES as readonly string[]).includes(type)
        ? (type as ImageType)
        : 'image/jpeg',
      data: photo.data.toString('base64'),
    },
  };
}

const fallbacks = (model: string) =>
  supportsFallbacks(model)
    ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }
    : {};

const MedicineSchema = z.object({
  name: z.string(),
  dose: z.string(),
  slots: z.array(z.enum(SLOTS)),
  food: z.enum(FOOD).nullable(),
  duration_days: z.number().nullable(),
  notes: z.string(),
});

const PrescriptionSchema = z.object({
  is_prescription: z.boolean(),
  medicines: z.array(MedicineSchema),
  other_instructions: z.array(z.string()),
  unclear: z.array(z.string()),
});

export interface Prescription {
  isPrescription: boolean;
  medicines: MedicineInfo[];
  otherInstructions: string[];
  unclear: string[];
}

const lines = (items: string[]) =>
  items
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 6);

/** Reads the medicines on a prescription photo, for `patient`, notes in `language`. */
export async function readPrescription(
  photo: Media,
  language: Language,
  patient: string,
): Promise<Prescription | null> {
  const model = env.CLAUDE_MODEL;
  const response = await getClaude().beta.messages.parse({
    model,
    max_tokens: 16000,
    // Handwriting is hard; a careful read matters more than speed here.
    output_config: { effort: 'medium', format: betaZodOutputFormat(PrescriptionSchema) },
    system: prescriptionPrompt(language, patient),
    messages: [
      {
        role: 'user',
        content: [imageBlock(photo), { type: 'text', text: 'Read this prescription.' }],
      },
    ],
    ...fallbacks(model),
  });
  const out = response.parsed_output;
  if (response.stop_reason === 'refusal' || !out) return null;
  return {
    isPrescription: out.is_prescription,
    medicines: normalizeMedicines(out.medicines),
    otherInstructions: lines(out.other_instructions),
    unclear: lines(out.unclear),
  };
}

const ScamSchema = z.object({
  verdict: z.enum(['scam', 'suspicious', 'safe']),
  reasons: z.array(z.string()),
  advice: z.string(),
});

export interface ScamVerdict {
  verdict: 'scam' | 'suspicious' | 'safe';
  reasons: string[];
  advice: string;
}

/** Is this message (text, or a screenshot) a scam? */
export async function checkScam(
  message: { text?: string; photo?: Media },
  language: Language,
): Promise<ScamVerdict | null> {
  const model = env.CLAUDE_MODEL;
  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (message.photo) content.push(imageBlock(message.photo));
  content.push({
    type: 'text',
    text: message.text?.trim()
      ? `The message they received:\n"""\n${message.text.slice(0, 4000)}\n"""`
      : 'The message they received is in this screenshot.',
  });
  const response = await getClaude().beta.messages.parse({
    model,
    max_tokens: 16000,
    output_config: { effort: 'low', format: betaZodOutputFormat(ScamSchema) },
    system: scamCheckPrompt(language),
    messages: [{ role: 'user', content }],
    ...fallbacks(model),
  });
  const out = response.parsed_output;
  if (response.stop_reason === 'refusal' || !out) return null;
  return {
    verdict: out.verdict,
    reasons: lines(out.reasons).slice(0, 3),
    advice: out.advice.trim(),
  };
}

const VisitSchema = z.object({
  medicines: z.array(MedicineSchema),
  food_advice: z.array(z.string()),
  tests: z.array(z.string()),
  next_visit: z.string().nullable(),
  unclear: z.array(z.string()),
  summary_mr: z.string(),
  summary_hi: z.string(),
  summary_en: z.string(),
});

export interface VisitSummary {
  medicines: MedicineInfo[];
  foodAdvice: string[];
  tests: string[];
  nextVisit: string | null;
  unclear: string[];
  summary: Record<Language, string>;
}

/** Summarises what the doctor said about `patient`; lists in `language`, summary in all three. */
export async function summarizeVisit(
  transcript: string,
  language: Language,
  patient: string,
): Promise<VisitSummary | null> {
  const model = env.CLAUDE_MODEL;
  const response = await getClaude().beta.messages.parse({
    model,
    max_tokens: 16000,
    output_config: { effort: 'medium', format: betaZodOutputFormat(VisitSchema) },
    system: visitSummaryPrompt(language, patient),
    messages: [
      {
        role: 'user',
        content: `What the doctor said about ${patient}:\n"""\n${transcript.slice(0, 20000)}\n"""`,
      },
    ],
    ...fallbacks(model),
  });
  const out = response.parsed_output;
  if (response.stop_reason === 'refusal' || !out) return null;
  const summary = {
    mr: out.summary_mr.trim(),
    hi: out.summary_hi.trim(),
    en: out.summary_en.trim(),
  };
  if (!summary[language]) return null;
  return {
    medicines: normalizeMedicines(out.medicines),
    foodAdvice: lines(out.food_advice),
    tests: lines(out.tests),
    nextVisit: out.next_visit?.trim() || null,
    unclear: lines(out.unclear),
    summary,
  };
}
