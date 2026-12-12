import { createHmac } from 'node:crypto';
import request from 'supertest';
import { companionReply } from '../src/ai/companion';
import { createApp } from '../src/app';
import { confirmDelete } from '../src/bot/deleteData';
import { env } from '../src/config/env';
import { planStatus } from '../src/features/billing/access';
import { runRenewalReminders } from '../src/features/billing/subscribe';
import { runReminders } from '../src/features/care/reminders';
import { runEveningPulse } from '../src/features/family/pulse';
import { Family } from '../src/models/Family';
import { Medicine } from '../src/models/Medicine';
import { Payment } from '../src/models/Payment';
import { createPaymentLink, isRazorpayConfigured } from '../src/payments/razorpay';
import { istDay } from '../src/utils/istDate';
import {
  CHILD,
  ELDER,
  outbox,
  runJob,
  say,
  setUp,
  tap,
  useConversationMocks,
  userOf,
} from './helpers/conversation';
import { useTestDb } from './helpers/db';

// Stage 6 part A: the Family plan (trial, Razorpay payment links, webhook, renewals) and the
// daily AI limit. Kamla (ELDER) and her son Ravi (CHILD).

jest.mock('../src/whatsapp/client');
jest.mock('../src/ai/sarvam');
jest.mock('../src/ai/companion');
jest.mock('../src/payments/razorpay', () => ({
  ...jest.requireActual('../src/payments/razorpay'),
  isRazorpayConfigured: jest.fn(),
  createPaymentLink: jest.fn(),
}));

useTestDb();
useConversationMocks();

const DAY_MS = 24 * 60 * 60 * 1000;
const saved = { ...env };

beforeEach(async () => {
  Object.assign(env, {
    BILLING_ENABLED: true,
    TRIAL_DAYS: 30,
    RAZORPAY_WEBHOOK_SECRET: 'whsec_test',
  });
  jest.mocked(isRazorpayConfigured).mockReturnValue(true);
  jest
    .mocked(createPaymentLink)
    .mockResolvedValue({ id: 'plink_1', shortUrl: 'https://rzp.io/i/abc' });
  await setUp(ELDER, 'Kamla', 'elder');
  const { code } = await Family.findById((await userOf(ELDER)).familyId).orFail();
  await say(CHILD, `JOIN ${code}`);
  await tap(CHILD, 'lang:mr');
  await tap(CHILD, 'consent:yes');
  await say(CHILD, 'Ravi');
});

afterEach(() => {
  Object.assign(env, saved);
});

async function endTrial() {
  const elder = await userOf(ELDER);
  await Family.collection.updateOne(
    { _id: elder.familyId! },
    { $set: { createdAt: new Date(Date.now() - 40 * DAY_MS) } },
  );
}

describe('plan rules', () => {
  const now = Date.UTC(2026, 11, 12);
  const createdAt = new Date(now - 10 * DAY_MS);

  it('gives a trial, then a paid plan, then expires', () => {
    expect(planStatus({ createdAt }, now)).toEqual({
      kind: 'trial',
      until: new Date(createdAt.getTime() + 30 * DAY_MS),
    });
    expect(planStatus({ createdAt, paidUntil: new Date(now + 50 * DAY_MS) }, now).kind).toBe(
      'paid',
    );
    expect(planStatus({ createdAt: new Date(now - 40 * DAY_MS) }, now).kind).toBe('expired');
    expect(
      planStatus({ createdAt: new Date(now - 40 * DAY_MS), paidUntil: new Date(now - DAY_MS) }, now)
        .kind,
    ).toBe('expired');
  });

  it('is off when payments are switched off', () => {
    env.BILLING_ENABLED = false;
    expect(planStatus({ createdAt: new Date(0) }, now)).toEqual({ kind: 'off' });
  });
});

describe('the Family plan', () => {
  it('shows the plan in More, and the trial end date', async () => {
    const [more] = await tap(CHILD, 'cmd:more');
    expect(more.ids).toContain('cmd:plan');
    const [status, choose] = await say(CHILD, 'प्लॅन');
    expect(status.text).toContain('मोफत ट्रायल');
    expect(choose.ids).toEqual(['pay:inr', 'pay:usd']);
  });

  it('lets family features run during the trial, and asks to pay after it', async () => {
    expect((await say(CHILD, 'औषध'))[0].ids).toContain(`med:for:${ELDER}`);
    await endTrial();
    const [gate] = await say(CHILD, 'औषध');
    expect(gate.text).toContain('फॅमिली प्लॅन');
    expect(gate.ids).toEqual(['pay:inr', 'pay:usd']);
    expect((await tap(CHILD, `med:add:${ELDER}`))[0].ids).toEqual(['pay:inr', 'pay:usd']);
    // Games, SOS and the scam check stay free.
    expect((await say(ELDER, 'कोडे'))[0].text).not.toContain('फॅमिली प्लॅन');
    expect((await say(ELDER, 'खरं की फसवं?'))[0].ids).toEqual(['draft:cancel']);
    const sos = await say(ELDER, 'वाचवा');
    expect(sos.some((s) => s.to === CHILD)).toBe(true);
  });

  it('stops family jobs for families without a plan', async () => {
    const elder = await userOf(ELDER);
    await Medicine.create({
      waId: ELDER,
      familyId: elder.familyId,
      name: 'BP',
      slots: ['morning'],
      source: 'typed',
      active: true,
      startOn: istDay().key,
    });
    const { year, month, day } = istDay();
    const eight = Date.UTC(year, month - 1, day, 2, 35);
    await endTrial();
    expect((await runJob(() => runReminders(eight))).sent).toHaveLength(0);
    expect((await runJob(() => runEveningPulse())).sent).toHaveLength(0);
  });

  it('sends a payment link, and Razorpay "paid" turns the plan on for everyone', async () => {
    await endTrial();
    const [link] = await tap(CHILD, 'pay:inr');
    expect(link.text).toContain('https://rzp.io/i/abc');
    const payment = await Payment.findOne().orFail();
    expect(payment).toMatchObject({
      amount: 19900,
      currency: 'INR',
      linkId: 'plink_1',
      status: 'created',
    });
    expect(jest.mocked(createPaymentLink).mock.calls[0][0]).toMatchObject({
      amount: 19900,
      currency: 'INR',
      referenceId: payment.id,
    });

    const body = JSON.stringify({
      event: 'payment_link.paid',
      payload: {
        payment_link: {
          entity: { id: 'plink_1', reference_id: payment.id, amount_paid: 19900, currency: 'INR' },
        },
        payment: { entity: { id: 'pay_1' } },
      },
    });
    const sign = (raw: string) => createHmac('sha256', 'whsec_test').update(raw).digest('hex');
    const app = createApp();
    jest.clearAllMocks();
    const res = await request(app)
      .post('/api/payments/razorpay')
      .set('Content-Type', 'application/json')
      .set('X-Razorpay-Signature', sign(body))
      .send(body)
      .expect(200);
    expect(res.body.result).toBe('extended');
    const sent = outbox();
    expect(sent.find((s) => s.to === CHILD)!.text).toContain('धन्यवाद');
    expect(sent.find((s) => s.to === ELDER)!.text).toContain('Ravi');

    const family = await Family.findById((await userOf(ELDER)).familyId).orFail();
    expect(family.paidUntil!.getTime()).toBeGreaterThan(Date.now() + 29 * DAY_MS);
    expect((await say(CHILD, 'औषध'))[0].ids).toContain(`med:for:${ELDER}`);

    // The same event again does not add another month.
    const again = await request(app)
      .post('/api/payments/razorpay')
      .set('Content-Type', 'application/json')
      .set('X-Razorpay-Signature', sign(body))
      .send(body)
      .expect(200);
    expect(again.body.result).toBe('already');
    // A bad signature is refused.
    await request(app)
      .post('/api/payments/razorpay')
      .set('Content-Type', 'application/json')
      .set('X-Razorpay-Signature', 'nope')
      .send(body)
      .expect(401);
  });

  it('does not extend the plan for a smaller amount', async () => {
    await tap(CHILD, 'pay:inr');
    const payment = await Payment.findOne().orFail();
    const body = JSON.stringify({
      event: 'payment_link.paid',
      payload: { payment_link: { entity: { id: 'plink_1', amount_paid: 100, currency: 'INR' } } },
    });
    const res = await request(createApp())
      .post('/api/payments/razorpay')
      .set('Content-Type', 'application/json')
      .set('X-Razorpay-Signature', createHmac('sha256', 'whsec_test').update(body).digest('hex'))
      .send(body)
      .expect(200);
    expect(res.body.result).toBe('mismatch');
    expect((await Payment.findById(payment.id))!.status).toBe('created');
  });

  it('says so when payments are not set up', async () => {
    jest.mocked(isRazorpayConfigured).mockReturnValue(false);
    const [reply] = await tap(CHILD, 'pay:usd');
    expect(reply.text).toContain('पेमेंट चालू नाही');
    expect(await Payment.countDocuments()).toBe(0);
  });

  it('reminds the family a few days before the plan ends, once', async () => {
    const elder = await userOf(ELDER);
    await Family.collection.updateOne(
      { _id: elder.familyId! },
      { $set: { createdAt: new Date(Date.now() - 28 * DAY_MS) } },
    );
    const { result, sent } = await runJob(() => runRenewalReminders());
    expect(result.families).toBe(1);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: CHILD, ids: ['pay:inr', 'pay:usd'] });
    expect((await runJob(() => runRenewalReminders())).sent).toHaveLength(0);
  });

  it('keeps payments for the accounts when someone deletes their data', async () => {
    await tap(CHILD, 'pay:inr');
    const child = await userOf(CHILD);
    child.deleteRequestedAt = new Date();
    await confirmDelete(child, 'mr');
    expect((await Payment.findOne().orFail()).waId).toBe('deleted');
  });

  it('everything is free with payments off', async () => {
    env.BILLING_ENABLED = false;
    await endTrial();
    expect((await say(CHILD, 'औषध'))[0].ids).toContain(`med:for:${ELDER}`);
    expect((await say(CHILD, 'प्लॅन'))[0].text).toContain('मोफत');
    expect((await tap(CHILD, 'cmd:more'))[0].ids).not.toContain('cmd:plan');
  });
});

describe('daily AI limit', () => {
  it('stops chat replies after the limit, with a game instead', async () => {
    env.DAILY_AI_LIMIT = 2;
    expect((await say(ELDER, 'आज छान ऊन आहे'))[0].text).toBe('छान!');
    expect((await say(ELDER, 'मी बागेत गेले होते'))[0].text).toBe('छान!');
    const [third] = await say(ELDER, 'तिथे मैत्रिणी भेटल्या');
    expect(third.text).toContain('उद्या पुन्हा बोलूया');
    expect(third.ids).toEqual(['cmd:kodi', 'cmd:mhani']);
    expect(companionReply).not.toHaveBeenCalled(); // since the last message
  });
});
