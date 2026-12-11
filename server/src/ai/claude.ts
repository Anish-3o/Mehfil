import Anthropic from '@anthropic-ai/sdk';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

let client: Anthropic | null = null;

export const isClaudeConfigured = (): boolean => Boolean(env.LLM_API_KEY);

// Created lazily, so the server starts (and tests run) without an API key.
// The key comes only from env; it is never sent anywhere else.
export function getClaude(): Anthropic {
  if (!env.LLM_API_KEY) {
    throw new AppError(503, 'AI is not set up yet: add LLM_API_KEY to server/.env');
  }
  client ??= new Anthropic({
    apiKey: env.LLM_API_KEY,
    // Someone is waiting on WhatsApp: fail fast instead of the SDK's 10-minute default.
    timeout: 30_000,
    maxRetries: 1,
  });
  return client;
}

// Models that accept the server-side `fallbacks` parameter. If one of them declines a
// request for safety reasons, the API retries it on a suitable model in the same call.
const FALLBACK_MODELS = new Set([
  'claude-opus-5-5',
  'claude-opus-5',
  'claude-sonnet-5-5',
  'claude-fable-5-1',
  'claude-fable-5-2',
]);

export const supportsFallbacks = (model: string): boolean => FALLBACK_MODELS.has(model);
