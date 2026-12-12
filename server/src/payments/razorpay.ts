import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

// Razorpay: payment links (UPI, cards, net banking) and the signature check on its webhook.
// Only the amount, a description and our own reference id are sent: no names or numbers.

const BASE_URL = 'https://api.razorpay.com/v1';
const TIMEOUT_MS = 15_000;

export const isRazorpayConfigured = (): boolean =>
  Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);

export interface PaymentLink {
  id: string;
  shortUrl: string;
}

/** Creates a payment link. `amount` is in the smallest unit (paise, cents). */
export async function createPaymentLink(args: {
  amount: number;
  currency: 'INR' | 'USD';
  description: string;
  referenceId: string;
  expiresAt: Date;
}): Promise<PaymentLink> {
  if (!isRazorpayConfigured()) throw new AppError(503, 'Payments are not set up yet.');
  const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/payment_links`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Basic ${auth}` },
      body: JSON.stringify({
        amount: args.amount,
        currency: args.currency,
        description: args.description,
        reference_id: args.referenceId,
        expire_by: Math.floor(args.expiresAt.getTime() / 1000),
        notes: { payment: args.referenceId },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new AppError(503, 'Could not reach Razorpay. Check the internet connection.');
  }
  const body = (await res.json().catch(() => null)) as {
    id?: string;
    short_url?: string;
    error?: { description?: string };
  } | null;
  if (!res.ok || !body?.id || !body.short_url) {
    console.error(`Razorpay payment link failed (${res.status}):`, body?.error?.description);
    throw new AppError(502, 'Razorpay did not create the payment link.');
  }
  return { id: body.id, shortUrl: body.short_url };
}

/** True if the webhook body was signed with our webhook secret (X-Razorpay-Signature). */
export function verifyRazorpaySignature(rawBody: Buffer, signature: string | undefined): boolean {
  if (!env.RAZORPAY_WEBHOOK_SECRET || !signature) return false;
  const expected = createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
