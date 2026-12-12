import { env } from '../config/env';
import { AppError } from '../utils/AppError';

// Talks to the WhatsApp Cloud API: text, buttons, lists, audio and media.
// Ported from legacy/python/app/services/whatsapp.py. Plain fetch, no SDK: these are a
// handful of small JSON and multipart calls documented by Meta.

const MAX_TEXT = 4096; // WhatsApp text message limit
const TIMEOUT_MS = 30_000;

const MEDIA_EXTENSIONS: Record<string, string> = {
  'audio/ogg': 'ogg',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/aac': 'aac',
  'audio/amr': 'amr',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

// The terminal chat (npm run chat, src/dev/chat.ts) sends messages here instead of to Meta.
// Only that script turns it on; the live bot never does.
export type LocalOutbox = (to: string, message: Record<string, unknown>) => void;
let localOutbox: LocalOutbox | null = null;
export function useLocalOutbox(outbox: LocalOutbox | null): void {
  localOutbox = outbox;
}

export const isWhatsAppConfigured = (): boolean =>
  Boolean(env.WHATSAPP_TOKEN && env.PHONE_NUMBER_ID);

function config() {
  if (!env.WHATSAPP_TOKEN || !env.PHONE_NUMBER_ID) {
    throw new AppError(503, 'WhatsApp is not set up: add WHATSAPP_TOKEN and PHONE_NUMBER_ID');
  }
  return {
    token: env.WHATSAPP_TOKEN,
    base: `https://graph.facebook.com/${env.GRAPH_API_VERSION}`,
    phoneNumberId: env.PHONE_NUMBER_ID,
  };
}

async function graph(path: string, init: RequestInit = {}): Promise<Response> {
  const { token, base } = config();
  const url = path.startsWith('https://') ? path : `${base}/${path}`;
  const res = await fetch(url, {
    ...init,
    headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    // Meta's error body explains the problem (expired token, wrong number, 24-hour window...).
    console.error(`WhatsApp ${init.method ?? 'GET'} ${path} failed (${res.status}): ${body}`);
    throw new AppError(502, `WhatsApp request failed (${res.status})`);
  }
  return res;
}

async function send(to: string, message: Record<string, unknown>): Promise<void> {
  if (localOutbox) {
    localOutbox(to, message);
    return;
  }
  const { phoneNumberId } = config();
  await graph(`${phoneNumberId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      ...message,
    }),
  });
}

export async function sendText(to: string, body: string): Promise<void> {
  for (let start = 0; start < body.length; start += MAX_TEXT) {
    await send(to, { type: 'text', text: { body: body.slice(start, start + MAX_TEXT) } });
  }
}

/** Up to 3 tap buttons. Titles are cut to WhatsApp's 20-character limit. */
export async function sendButtons(
  to: string,
  body: string,
  buttons: { id: string; title: string }[],
): Promise<void> {
  await send(to, {
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text: body.slice(0, 1024) },
      action: {
        buttons: buttons.slice(0, 3).map((b) => ({
          type: 'reply',
          reply: { id: b.id.slice(0, 256), title: b.title.slice(0, 20) },
        })),
      },
    },
  });
}

/**
 * An approved template message: the only way to message someone who has not written to us
 * in the last 24 hours. Parameters fill {{1}}, {{2}}… in the template body. WhatsApp refuses
 * line breaks and tabs in parameters, so they are flattened here.
 */
export async function sendTemplate(
  to: string,
  name: string,
  languageCode: string,
  params: string[],
): Promise<void> {
  await send(to, {
    type: 'template',
    template: {
      name,
      language: { code: languageCode },
      components: [
        {
          type: 'body',
          parameters: params.map((p) => ({
            type: 'text',
            text: p
              .replace(/\s*\n\s*/g, ' · ')
              .replace(/\s{4,}/g, ' ')
              .slice(0, 700),
          })),
        },
      ],
    },
  });
}

/** A menu with up to 10 rows, opened by tapping `buttonLabel`. */
export async function sendList(
  to: string,
  body: string,
  buttonLabel: string,
  rows: { id: string; title: string; description?: string }[],
): Promise<void> {
  await send(to, {
    type: 'interactive',
    interactive: {
      type: 'list',
      body: { text: body.slice(0, 1024) },
      action: {
        button: buttonLabel.slice(0, 20),
        sections: [
          {
            title: 'Options',
            rows: rows.slice(0, 10).map((r) => ({
              id: r.id.slice(0, 200),
              title: r.title.slice(0, 24),
              // Optional; WhatsApp rejects an empty description.
              ...(r.description ? { description: r.description.slice(0, 72) } : {}),
            })),
          },
        ],
      },
    },
  });
}

export async function uploadMedia(data: Buffer, mimeType: string): Promise<string> {
  if (localOutbox) return 'local-media';
  const { phoneNumberId } = config();
  const base = mimeType.split(';')[0].trim();
  const form = new FormData();
  form.append('messaging_product', 'whatsapp');
  form.append('type', base);
  form.append(
    'file',
    new Blob([new Uint8Array(data)], { type: base }),
    `media.${MEDIA_EXTENSIONS[base] ?? 'bin'}`,
  );
  const res = await graph(`${phoneNumberId}/media`, { method: 'POST', body: form });
  const json = (await res.json()) as { id?: string };
  if (!json.id) throw new AppError(502, 'WhatsApp media upload returned no id');
  return json.id;
}

/** Sends an audio message. OGG/Opus shows as a voice note; MP3 shows as an audio file. */
export async function sendAudio(to: string, data: Buffer, mimeType: string): Promise<void> {
  const mediaId = await uploadMedia(data, mimeType);
  await send(to, { type: 'audio', audio: { id: mediaId } });
}

/** Sends a photo (a dish cooked from Aaji's recipe, passed on to her). */
export async function sendImage(to: string, data: Buffer, mimeType: string): Promise<void> {
  const mediaId = await uploadMedia(data, mimeType);
  await send(to, { type: 'image', image: { id: mediaId } });
}

/** Step 1: ask Meta for the file's URL. Step 2: download it (which also needs the token). */
export async function downloadMedia(mediaId: string): Promise<{ data: Buffer; mimeType: string }> {
  const info = (await (await graph(mediaId)).json()) as { url?: string; mime_type?: string };
  if (!info.url) throw new AppError(502, 'WhatsApp returned no media URL');
  const file = await graph(info.url);
  return {
    data: Buffer.from(await file.arrayBuffer()),
    mimeType: info.mime_type ?? 'application/octet-stream',
  };
}
