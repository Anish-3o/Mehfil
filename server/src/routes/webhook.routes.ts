import express, { Router } from 'express';
import { handleMessage } from '../bot/handleMessage';
import { env, shouldCheckSignature } from '../config/env';
import { t } from '../i18n/messages';
import { sendText } from '../whatsapp/client';
import { parseWebhook, type IncomingMessage } from '../whatsapp/parser';
import { verifySignature } from '../whatsapp/signature';

export const webhookRouter = Router();

// Meta calls this once when you save the webhook URL in the dashboard. Answering with the
// challenge proves we own the URL; the verify token proves Meta is the one asking.
webhookRouter.get('/', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && env.VERIFY_TOKEN && token === env.VERIFY_TOKEN) {
    res.type('text/plain').send(typeof challenge === 'string' ? challenge : '');
    return;
  }
  res.sendStatus(403);
});

// Every incoming WhatsApp message (and delivery status update) arrives here.
// express.raw keeps the exact bytes, which the signature check needs.
webhookRouter.post('/', express.raw({ type: '*/*', limit: '1mb' }), async (req, res) => {
  const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);

  if (
    shouldCheckSignature() &&
    !verifySignature(raw, req.get('x-hub-signature-256'), env.APP_SECRET)
  ) {
    console.warn('Rejected webhook with a bad or missing signature');
    res.sendStatus(401);
    return;
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw.toString('utf8') || '{}');
  } catch {
    res.sendStatus(400);
    return;
  }

  // Messages are handled BEFORE answering. On Vercel a function may be frozen as soon as it
  // responds, so work started after the response could silently stop. If this takes long and
  // Meta retries, the duplicate check in handleMessage stops a second reply.
  for (const msg of parseWebhook(payload)) {
    await safeHandle(msg);
  }

  // Always 200, so Meta does not keep re-sending messages we have already handled.
  res.json({ ok: true });
});

async function safeHandle(msg: IncomingMessage): Promise<void> {
  try {
    await handleMessage(msg);
  } catch (err) {
    console.error(`Failed to handle message ${msg.id}:`, err);
    try {
      await sendText(msg.waId, t(env.DEFAULT_LANGUAGE, 'error'));
    } catch (sendErr) {
      console.error('Could not send the error message either:', sendErr);
    }
  }
}
