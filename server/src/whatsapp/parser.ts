// Turns Meta's webhook JSON into simple message objects.
// Ported from legacy/python/app/bot/parser.py.

export type MessageType = 'text' | 'audio' | 'image' | 'video' | 'document' | 'sticker' | string;

export interface IncomingMessage {
  id: string;
  /** Sender's WhatsApp ID (their phone number with country code). */
  waId: string;
  type: MessageType;
  text?: string;
  /** Id of a tapped button, list row or template quick reply. */
  buttonId?: string;
  mediaId?: string;
  mimeType?: string;
  profileName?: string;
  /** The person forwarded it from another chat (used to offer a scam check). */
  forwarded?: boolean;
}

const MEDIA_TYPES = new Set(['audio', 'image', 'document', 'video', 'sticker']);

// Only the parts of Meta's payload we read. Everything is optional: Meta adds fields over
// time, and a malformed payload must never crash the webhook.
interface WebhookPayload {
  entry?: {
    changes?: {
      value?: {
        contacts?: { wa_id?: string; profile?: { name?: string } }[];
        messages?: RawMessage[];
      };
    }[];
  }[];
}

interface RawMessage {
  id?: string;
  from?: string;
  type?: string;
  text?: { body?: string };
  button?: { text?: string; payload?: string };
  interactive?: {
    button_reply?: { id?: string; title?: string };
    list_reply?: { id?: string; title?: string };
  };
  context?: { forwarded?: boolean; frequently_forwarded?: boolean };
  [mediaType: string]: unknown;
}

/** Returns incoming user messages. Status updates (sent/delivered/read) are ignored. */
export function parseWebhook(payload: unknown): IncomingMessage[] {
  const messages: IncomingMessage[] = [];
  for (const entry of (payload as WebhookPayload)?.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value ?? {};
      const names = new Map((value.contacts ?? []).map((c) => [c.wa_id, c.profile?.name] as const));
      for (const msg of value.messages ?? []) {
        // Newer payloads may identify some users by a business-scoped user ID instead of
        // "from". Those are skipped for now; check Meta's webhook docs if you need them.
        if (!msg.from || !msg.id) continue;
        messages.push(parseOne(msg, msg.id, msg.from, names.get(msg.from)));
      }
    }
  }
  return messages;
}

function parseOne(msg: RawMessage, id: string, waId: string, profileName?: string) {
  const type = msg.type ?? 'unknown';
  const parsed: IncomingMessage = { id, waId, type, profileName };
  if (msg.context?.forwarded || msg.context?.frequently_forwarded) parsed.forwarded = true;

  if (type === 'text') {
    parsed.text = msg.text?.body ?? '';
  } else if (MEDIA_TYPES.has(type)) {
    const media = (msg[type] ?? {}) as { id?: string; mime_type?: string };
    parsed.mediaId = media.id;
    parsed.mimeType = media.mime_type;
    // An audio file or photo shared from the phone's files arrives as a "document".
    if (type === 'document' && media.mime_type?.startsWith('audio/')) parsed.type = 'audio';
    if (type === 'document' && media.mime_type?.startsWith('image/')) parsed.type = 'image';
  } else if (type === 'button') {
    // Quick reply on a template message.
    parsed.type = 'text';
    parsed.text = msg.button?.text ?? '';
    parsed.buttonId = msg.button?.payload || undefined;
  } else if (type === 'interactive') {
    // Reply button or list row.
    const reply = msg.interactive?.button_reply ?? msg.interactive?.list_reply ?? {};
    parsed.type = 'text';
    parsed.text = reply.title ?? '';
    parsed.buttonId = reply.id || undefined;
  }
  return parsed;
}
