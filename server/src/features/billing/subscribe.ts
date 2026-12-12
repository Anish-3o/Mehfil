import { env } from '../../config/env';
import { languageOf, notify, tally, type NotifyResult } from '../../bot/notify';
import type { Reply } from '../../bot/reply';
import { t, type Language } from '../../i18n/messages';
import { Family } from '../../models/Family';
import { Payment } from '../../models/Payment';
import { User, type UserDoc } from '../../models/User';
import { createPaymentLink, isRazorpayConfigured } from '../../payments/razorpay';
import { istDay, istDayAfter } from '../../utils/istDate';
import { formatDate, payButtons, planStatus, trialEnd, userPlanStatus } from './access';

// "प्लॅन": the family's plan, and paying for it with a Razorpay payment link (UPI, card).
// Razorpay tells us when a link is paid (routes/payments.routes.ts → paymentLinkPaid), and the
// family's plan is extended by a month. A few days before it ends, the family is reminded.

const PLAN_DAYS = 30;
const LINK_DAYS = 7;
const REMIND_DAYS_BEFORE = 3;

/** "प्लॅन": where the family stands, with buttons to pay. */
export async function planCommand(user: UserDoc, language: Language): Promise<Reply[]> {
  const status = await userPlanStatus(user);
  if (status.kind === 'off') return [{ text: t(language, 'planFree') }];
  const params = { date: formatDate(status.until, language), inr: env.PRICE_INR_MONTH };
  const key =
    status.kind === 'trial' ? 'planTrial' : status.kind === 'paid' ? 'planPaid' : 'planExpired';
  return [
    { text: `${t(language, key, params)}\n\n${t(language, 'planIncludes')}` },
    { text: t(language, 'planChoose'), buttons: payButtons(language) },
  ];
}

/** "pay:inr" / "pay:usd": a payment link for one month. */
export async function payButton(
  user: UserDoc,
  buttonId: string,
  language: Language,
): Promise<Reply[] | null> {
  if (buttonId !== 'pay:inr' && buttonId !== 'pay:usd') return null;
  if (!env.BILLING_ENABLED) return [{ text: t(language, 'planFree') }];
  if (!user.familyId) return [{ text: t(language, 'payNoFamily') }];
  if (!isRazorpayConfigured()) return [{ text: t(language, 'payNotSetUp') }];

  const plan = buttonId === 'pay:inr' ? 'inr' : 'usd';
  const amount = plan === 'inr' ? env.PRICE_INR_MONTH * 100 : env.PRICE_USD_MONTH * 100;
  const currency = plan === 'inr' ? 'INR' : 'USD';
  const payment = await Payment.create({
    familyId: user.familyId,
    waId: user.waId,
    plan,
    amount,
    currency,
    days: PLAN_DAYS,
  });
  try {
    const link = await createPaymentLink({
      amount,
      currency,
      description: 'Mehfil Family plan, 1 month',
      referenceId: payment.id as string,
      expiresAt: new Date(Date.now() + LINK_DAYS * 24 * 60 * 60 * 1000),
    });
    payment.linkId = link.id;
    payment.shortUrl = link.shortUrl;
    await payment.save();
    return [{ text: t(language, 'payLink', { url: link.shortUrl, days: LINK_DAYS }) }];
  } catch (err) {
    console.error('Payment link failed:', err);
    await payment.deleteOne();
    return [{ text: t(language, 'payNotSetUp') }];
  }
}

/**
 * Razorpay says a payment link was paid. Extends the family's plan once (Razorpay may send
 * the same event more than once) and thanks the family. Returns what happened.
 */
export async function paymentLinkPaid(event: {
  linkId?: string;
  referenceId?: string;
  amountPaid?: number;
  currency?: string;
  paymentId?: string;
}): Promise<'extended' | 'already' | 'unknown' | 'mismatch'> {
  const payment = await Payment.findOne(
    event.linkId ? { linkId: event.linkId } : { _id: event.referenceId },
  ).catch(() => null);
  if (!payment) return 'unknown';
  if ((event.amountPaid ?? 0) < payment.amount || event.currency !== payment.currency) {
    console.error(`Payment ${payment.id}: paid amount or currency does not match`, event);
    return 'mismatch';
  }
  // Only the first event for this payment extends the plan.
  const claimed = await Payment.findOneAndUpdate(
    { _id: payment._id, status: 'created' },
    { $set: { status: 'paid', paidAt: new Date(), paymentId: event.paymentId } },
  );
  if (!claimed) return 'already';

  const family = await Family.findById(payment.familyId);
  if (!family) return 'unknown';
  // Paying early adds to the time already paid for (or the trial still running).
  const from = Math.max(Date.now(), family.paidUntil?.getTime() ?? 0, trialEnd(family).getTime());
  family.paidUntil = new Date(from + payment.days * 24 * 60 * 60 * 1000);
  family.set('renewalNoticeFor', undefined);
  await family.save();

  const payer = await User.findOne({ waId: payment.waId });
  const everyone = await User.find({ familyId: family._id, step: 'done' });
  for (const person of everyone) {
    const lang = languageOf(person);
    const date = formatDate(family.paidUntil, lang);
    const text =
      person.waId === payment.waId
        ? t(lang, 'payThanks', { date })
        : t(lang, 'payThanksFamily', { name: payer?.name ?? '', date });
    await notify(person, [{ text }], { name: 'mehfil_update', summary: text });
  }
  return 'extended';
}

/** Part of the morning job: tell families their plan (or trial) ends in a few days, once. */
export async function runRenewalReminders(now = Date.now()) {
  if (!env.BILLING_ENABLED) return { families: 0 };
  const today = istDay(now).key;
  const last = istDayAfter(now, REMIND_DAYS_BEFORE).key;
  const results: NotifyResult[] = [];
  let families = 0;
  for (const family of await Family.find()) {
    const status = planStatus(family, now);
    if (status.kind === 'expired' || status.kind === 'off') continue;
    const endKey = istDay(status.until.getTime()).key;
    if (endKey < today || endKey > last || family.renewalNoticeFor === endKey) continue;
    families++;
    family.renewalNoticeFor = endKey;
    await family.save();
    // The family members usually pay; if there are none, the elders are told.
    const people = await User.find({ familyId: family._id, step: 'done' });
    const payers = people.some((p) => p.role === 'family')
      ? people.filter((p) => p.role === 'family')
      : people;
    for (const person of payers) {
      const lang = languageOf(person);
      const text = t(lang, 'planEndsSoon', { date: formatDate(status.until, lang) });
      results.push(
        await notify(person, [{ text, buttons: payButtons(lang) }], {
          name: 'mehfil_update',
          summary: text,
        }),
      );
    }
  }
  return { families, ...tally(results) };
}
