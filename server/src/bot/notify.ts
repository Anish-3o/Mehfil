import { env } from '../config/env';
import { t, type Language, type MessageKey } from '../i18n/messages';
import type { UserDoc } from '../models/User';
import { sendTemplate } from '../whatsapp/client';
import { sendReplies, type Reply } from './reply';

// Messages the bot starts (Family Pulse, a family member's message, the weekly question,
// SOS). WhatsApp allows free messages only within 24 hours of the person's last message to
// us. Outside that window only a Meta-approved template can be sent, and Meta charges for it.
//
// Two templates, created in WhatsApp Manager in mr, hi and en (see README, "Templates"):
//   mehfil_update  "{{1}}: {{2}}"-style news, e.g. the evening card or a family message
//   mehfil_alert   urgent: someone asked for help

export type TemplateName = 'mehfil_update' | 'mehfil_alert';
export type NotifyResult = 'sent' | 'templated' | 'skipped' | 'failed';

// A little short of 24 hours, so a message is never sent just as the window closes.
const WINDOW_MS = 23.5 * 60 * 60 * 1000;

export function inWindow(user: UserDoc, now = Date.now()): boolean {
  return Boolean(user.lastInboundAt && now - user.lastInboundAt.getTime() < WINDOW_MS);
}

/**
 * Sends `replies` if the window is open; otherwise the template, with `summary` (one line)
 * as its text, if templates are turned on. Never throws: one failed person must not stop
 * a job that messages many families.
 */
export async function notify(
  user: UserDoc,
  replies: Reply[],
  template: { name: TemplateName; summary: string },
): Promise<NotifyResult> {
  const language = (user.language as Language | undefined) ?? env.DEFAULT_LANGUAGE;
  try {
    if (inWindow(user)) {
      await sendReplies(user.waId, replies, null);
      return 'sent';
    }
    if (!env.USE_TEMPLATES) return 'skipped';
    await sendTemplate(user.waId, template.name, language, [user.name ?? '', template.summary]);
    return 'templated';
  } catch (err) {
    console.error(`Could not notify ${user.waId}:`, err);
    return 'failed';
  }
}

/**
 * Sends `replies` only if the window is open, never a template: for live game messages
 * (family Tambola numbers, a vote just received) that would be stale or costly as a
 * template. Returns true if sent. Never throws.
 */
export async function sendIfOpen(user: UserDoc, replies: Reply[]): Promise<boolean> {
  if (!inWindow(user)) return false;
  try {
    await sendReplies(user.waId, replies, null);
    return true;
  } catch (err) {
    console.error(`Could not message ${user.waId}:`, err);
    return false;
  }
}

/** Counts results, for job summaries and alert records. */
export function tally(results: NotifyResult[]): Record<NotifyResult, number> {
  const counts = { sent: 0, templated: 0, skipped: 0, failed: 0 };
  for (const r of results) counts[r]++;
  return counts;
}

/** The person's language, falling back to the default. */
export const languageOf = (user: UserDoc): Language =>
  (user.language as Language | undefined) ?? env.DEFAULT_LANGUAGE;

/** A one-line message for a template, in the person's language. */
export const summaryLine = (
  user: UserDoc,
  key: MessageKey,
  params: Record<string, string | number> = {},
) => t(languageOf(user), key, params);
