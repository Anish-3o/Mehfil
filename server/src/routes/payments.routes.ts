import express, { Router } from 'express';
import { paymentLinkPaid } from '../features/billing/subscribe';
import { verifyRazorpaySignature } from '../payments/razorpay';

// Razorpay webhook (Dashboard → Webhooks, event "payment_link.paid"). Mounted before
// express.json(): the signature is over the exact raw bytes. Razorpay retries on a non-2xx
// answer, so a database error answers 500 (try again) and anything else 200.

export const paymentsRouter = Router();

interface RazorpayEvent {
  event?: string;
  payload?: {
    payment_link?: {
      entity?: { id?: string; reference_id?: string; amount_paid?: number; currency?: string };
    };
    payment?: { entity?: { id?: string } };
  };
}

paymentsRouter.post('/razorpay', express.raw({ type: '*/*', limit: '1mb' }), async (req, res) => {
  const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  if (!verifyRazorpaySignature(raw, req.get('x-razorpay-signature'))) {
    console.warn('Rejected Razorpay webhook with a bad or missing signature');
    res.sendStatus(401);
    return;
  }
  let event: RazorpayEvent;
  try {
    event = JSON.parse(raw.toString('utf8')) as RazorpayEvent;
  } catch {
    res.sendStatus(400);
    return;
  }
  if (event.event !== 'payment_link.paid') {
    res.json({ ok: true, ignored: event.event ?? 'unknown' });
    return;
  }
  const link = event.payload?.payment_link?.entity ?? {};
  try {
    const result = await paymentLinkPaid({
      linkId: link.id,
      referenceId: link.reference_id,
      amountPaid: link.amount_paid,
      currency: link.currency,
      paymentId: event.payload?.payment?.entity?.id,
    });
    console.log(`Razorpay payment_link.paid ${link.id}: ${result}`);
    res.json({ ok: true, result });
  } catch (err) {
    console.error('Razorpay webhook failed:', err);
    res.sendStatus(500);
  }
});
