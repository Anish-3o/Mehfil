import { createHmac } from 'node:crypto';

// Builds webhook bodies shaped like Meta's, and signs them like Meta does.

export function sign(body: string, secret = process.env.APP_SECRET as string): string {
  return 'sha256=' + createHmac('sha256', secret).update(body).digest('hex');
}

export function webhookBody(messages: Record<string, unknown>[], name = 'Kamla'): string {
  return JSON.stringify({
    object: 'whatsapp_business_account',
    entry: [
      {
        id: 'WABA_ID',
        changes: [
          {
            field: 'messages',
            value: {
              messaging_product: 'whatsapp',
              contacts: [{ wa_id: '919800000001', profile: { name } }],
              messages,
            },
          },
        ],
      },
    ],
  });
}

export const textMessage = (body: string, id = 'wamid.text1') => ({
  from: '919800000001',
  id,
  timestamp: '1765400000',
  type: 'text',
  text: { body },
});

export const voiceMessage = (id = 'wamid.voice1') => ({
  from: '919800000001',
  id,
  timestamp: '1765400000',
  type: 'audio',
  audio: { id: 'MEDIA_1', mime_type: 'audio/ogg; codecs=opus', voice: true },
});
