import 'dotenv/config';
import { z } from 'zod';

// An empty value in .env ("KEY=") counts as "not set".
const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional());

// Every environment variable the API needs, validated once at startup.
// If something is wrong, the server refuses to start with a clear message.
const envSchema = z.object({
  // On Vercel (which sets VERCEL=1) the default is production.
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default(process.env.VERCEL ? 'production' : 'development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGO_URI: z.string().min(1).default('mongodb://localhost:27017/mehfil'),

  // WhatsApp Cloud API. Optional so the server (and tests) can start without them;
  // the WhatsApp service answers 503 "not set up" when they are missing.
  WHATSAPP_TOKEN: optional(z.string().min(1)),
  PHONE_NUMBER_ID: optional(z.string().regex(/^\d+$/, 'must be digits only')),
  VERIFY_TOKEN: optional(z.string().min(1)),
  APP_SECRET: optional(z.string().min(1)),
  GRAPH_API_VERSION: z
    .string()
    .regex(/^v\d+\.\d+$/)
    .default('v23.0'),
  // Lets you test the webhook locally with hand-made requests. Never honoured in production.
  SKIP_SIGNATURE_CHECK: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),

  // Anthropic API key. Optional: without it the server runs, and replies say AI is not set up.
  LLM_API_KEY: optional(z.string().min(1)),
  CLAUDE_MODEL: z.string().min(1).default('claude-opus-5-5'),
  // Sarvam AI: speech-to-text and voice for Indian languages (same as BillBol).
  SARVAM_API_KEY: optional(z.string().min(1)),
  SARVAM_SPEAKER: z.preprocess(
    (v) => (v === '' ? undefined : v),
    z
      .string()
      .regex(/^[a-z_]+$/)
      .default('shubh'),
  ),

  // Language for the very first messages, before a person chooses theirs.
  DEFAULT_LANGUAGE: z.enum(['mr', 'hi', 'en']).default('mr'),
  // The bot's own WhatsApp number (country code + number, digits only). Optional: used for
  // the wa.me link a family member forwards to their parent.
  BOT_PHONE_NUMBER: optional(z.string().regex(/^\d{10,15}$/, 'digits only, with country code')),

  // Scheduled jobs (Family Pulse, weekly question) call /api/cron/* with
  // "Authorization: Bearer <CRON_SECRET>". Vercel Cron sends it for you. Unset = cron disabled.
  CRON_SECRET: optional(z.string().min(16, 'use at least 16 random characters')),
  // Messages the bot starts outside WhatsApp's 24-hour window need Meta-approved templates
  // (see README, "Templates"). Leave false until mehfil_update and mehfil_alert are approved;
  // until then such messages are skipped.
  USE_TEMPLATES: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),

  // Mehfil Radio worker (src/worker/radio.ts): the ffmpeg program that joins the audio.
  // Not needed on Vercel. Empty = "ffmpeg" on the PATH.
  FFMPEG_PATH: optional(z.string().min(1)),

  // Family plan (Stage 6). Off by default: everything is free (the pilot). When true, the
  // family features (see features/billing/access.ts) need a free trial or a paid plan.
  // SOS and the scam check are always free.
  BILLING_ENABLED: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  TRIAL_DAYS: z.coerce.number().int().min(0).max(365).default(30),
  PRICE_INR_MONTH: z.coerce.number().int().positive().default(199),
  PRICE_USD_MONTH: z.coerce.number().int().positive().default(5),
  // Razorpay (payment links + webhook). Optional: without them "Pay" says payments are not set up.
  RAZORPAY_KEY_ID: optional(z.string().min(1)),
  RAZORPAY_KEY_SECRET: optional(z.string().min(1)),
  RAZORPAY_WEBHOOK_SECRET: optional(z.string().min(1)),

  // The site's address (e.g. https://mehfil.vercel.app), for links such as the privacy policy.
  PUBLIC_URL: optional(z.string().url()),

  // Friendly chat replies (Claude) per person per day; after that, a nudge to play a game.
  DAILY_AI_LIMIT: z.coerce.number().int().min(1).default(80),

  // Pilot team: WhatsApp numbers (country code + number, comma-separated) that may ask the bot
  // for the pilot report ("report") and get it every Sunday. Empty = nobody.
  ADMIN_NUMBERS: z
    .string()
    .default('')
    .transform((v) =>
      v
        .split(',')
        .map((n) => n.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.string().regex(/^\d{10,15}$/, 'digits only, with country code'))),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

// The signature check can only be skipped outside production, whatever the env says.
export const shouldCheckSignature = (): boolean =>
  env.NODE_ENV === 'production' || !env.SKIP_SIGNATURE_CHECK;
