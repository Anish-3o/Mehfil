import { createHmac, timingSafeEqual } from 'node:crypto';

// Meta signs every webhook call with your App Secret (header: X-Hub-Signature-256).
// Recomputing that signature proves the call really came from Meta, not from someone
// who found the webhook URL. Ported from legacy/python/app/core/security.py.
export function verifySignature(
  rawBody: Buffer,
  signatureHeader: string | undefined,
  appSecret: string | undefined,
): boolean {
  if (!appSecret || !signatureHeader?.startsWith('sha256=')) return false;

  const expected = Buffer.from(
    'sha256=' + createHmac('sha256', appSecret).update(rawBody).digest('hex'),
  );
  const sent = Buffer.from(signatureHeader);
  // timingSafeEqual takes the same time for every wrong guess, so the signature cannot be
  // worked out by timing. It needs equal lengths, hence the length check first.
  return sent.length === expected.length && timingSafeEqual(sent, expected);
}
