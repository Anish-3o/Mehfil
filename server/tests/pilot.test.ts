import request from 'supertest';
import { companionReply } from '../src/ai/companion';
import { createApp } from '../src/app';
import { env } from '../src/config/env';
import { runFeedbackAsks } from '../src/features/pilot/feedback';
import { pilotReport, reportText, sendReportToAdmins } from '../src/features/pilot/report';
import { t } from '../src/i18n/messages';
import { DailyActivity } from '../src/models/DailyActivity';
import { Family } from '../src/models/Family';
import { Feedback } from '../src/models/Feedback';
import { User } from '../src/models/User';
import { istDay } from '../src/utils/istDate';
import {
  CHILD,
  ELDER,
  runJob,
  say,
  setUp,
  speak,
  tap,
  useConversationMocks,
  userOf,
  type Sent,
} from './helpers/conversation';
import { useTestDb } from './helpers/db';

// Stage 3, the pilot: activity counts, the pilot report, and the feedback question.
// Kamla (ELDER) and her son Ravi (CHILD). Ravi is on the pilot team in some tests.

jest.mock('../src/whatsapp/client');
jest.mock('../src/ai/sarvam');
jest.mock('../src/ai/companion');

useTestDb();
useConversationMocks();

const DAY_MS = 24 * 60 * 60 * 1000;

beforeEach(async () => {
  await setUp(ELDER, 'Kamla', 'elder');
  const { code } = await Family.findById((await userOf(ELDER)).familyId).orFail();
  await say(CHILD, `JOIN ${code}`);
  await tap(CHILD, 'lang:mr');
  await tap(CHILD, 'consent:yes');
  await say(CHILD, 'Ravi');
});

afterEach(() => {
  env.ADMIN_NUMBERS = [];
});

const to = (sent: Sent[], waId: string) => sent.filter((s) => s.to === waId);
const joinedDaysAgo = (waId: string, days: number) =>
  User.updateOne({ waId }, { consentAt: new Date(Date.now() - days * DAY_MS) });

describe('activity', () => {
  it('counts messages and voice notes per person per day, without content', async () => {
    await speak(ELDER, 'नमस्कार');
    const row = await DailyActivity.findOne({ waId: ELDER, day: istDay().key }).lean().orFail();
    // Setup took 5 messages, plus the voice note.
    expect(row).toMatchObject({ role: 'elder', messages: 6, voice: 1 });
    // Only counts (the voice note was chatted about, so it counted an AI reply too).
    expect(Object.keys(row).sort()).toEqual([
      '__v',
      '_id',
      'aiReplies',
      'day',
      'messages',
      'role',
      'voice',
      'waId',
    ]);
  });
});

describe('pilot report', () => {
  it('counts people, activity and retention by week since joining', async () => {
    // Kamla joined 22 days ago and wrote in week 1 and week 3, but not week 2.
    await joinedDaysAgo(ELDER, 22);
    const dayKey = (daysAgo: number) => istDay(Date.now() - daysAgo * DAY_MS).key;
    await DailyActivity.create([
      { waId: ELDER, day: dayKey(19), role: 'elder', messages: 3 },
      { waId: ELDER, day: dayKey(3), role: 'elder', messages: 2, voice: 2 },
    ]);

    const report = await pilotReport();
    expect(report.people).toEqual({ elders: 1, family: 1, connectedFamilies: 1 });
    expect(report.active).toEqual({ eldersToday: 1, elders7d: 1, family7d: 1 });
    expect(report.retention).toEqual([
      { week: 1, joined: 1, active: 1 },
      { week: 2, joined: 1, active: 0 },
      { week: 3, joined: 1, active: 1 },
    ]);
    const text = reportText(report);
    expect(text).toContain('Week 3: 1/1 (100%)');
    expect(text).toContain('Week 2: 0/1 (0%)');
  });

  it('the pilot team gets it by sending "report"; for anyone else it is just chat', async () => {
    env.ADMIN_NUMBERS = [CHILD];
    const [report] = await say(CHILD, 'report');
    expect(report.text).toMatch(/^📊 \*Mehfil pilot report\*/);

    jest.mocked(companionReply).mockClear();
    await say(ELDER, 'report');
    expect(jest.mocked(companionReply)).toHaveBeenCalled();
  });

  it('goes to the pilot team on Sunday, and is available as JSON with the secret', async () => {
    env.ADMIN_NUMBERS = [CHILD];
    const { result, sent } = await runJob(() => sendReportToAdmins());
    expect(result).toMatchObject({ admins: 1, sent: 1 });
    expect(sent[0].text).toContain('Mehfil pilot report');

    const app = createApp();
    await request(app).get('/api/admin/report').expect(401);
    const res = await request(app)
      .get('/api/admin/report')
      .set('Authorization', `Bearer ${process.env.CRON_SECRET}`)
      .expect(200);
    expect(res.body.people).toEqual({ elders: 1, family: 1, connectedFamilies: 1 });
  });
});

describe('feedback', () => {
  it('a rating, then a spoken comment; the pilot team hears both', async () => {
    env.ADMIN_NUMBERS = [CHILD];
    const [ask] = await say(ELDER, 'अभिप्राय');
    expect(ask).toMatchObject({
      text: t('mr', 'feedbackAsk'),
      ids: ['fb:love', 'fb:ok', 'fb:dislike'],
    });

    const rated = await tap(ELDER, 'fb:love');
    expect(to(rated, ELDER)[0]).toMatchObject({
      text: t('mr', 'feedbackThanks'),
      ids: ['fb:skip'],
    });
    expect(to(rated, CHILD)[0].text).toBe('📝 Feedback from Kamla (elder): 😍');

    const commented = await speak(ELDER, 'अंताक्षरी खूप आवडली');
    expect(to(commented, ELDER)[0].text).toBe(t('mr', 'feedbackDone'));
    expect(to(commented, CHILD)[0].text).toContain('"अंताक्षरी खूप आवडली"');
    expect(await Feedback.findOne({ waId: ELDER })).toMatchObject({
      rating: 'love',
      comment: 'अंताक्षरी खूप आवडली',
      role: 'elder',
    });

    const text = reportText(await pilotReport());
    expect(text).toContain('😍 1 · 🙂 0 · 🙁 0');
    expect(text).toContain('Kamla (elder');
  });

  it('"No, thanks" or any command skips the comment', async () => {
    await say(ELDER, 'अभिप्राय');
    await tap(ELDER, 'fb:dislike');
    expect((await tap(ELDER, 'fb:skip'))[0].text).toBe(t('mr', 'feedbackDone'));

    await tap(ELDER, 'fb:ok');
    expect((await say(ELDER, 'कोडे'))[0].ids).toEqual(['game:reveal']);
    expect((await userOf(ELDER)).pendingFeedback).toBeFalsy();
    expect(await Feedback.countDocuments({ comment: { $exists: true } })).toBe(0);
  });

  it('is asked after 1 week and after 3 weeks, once each, only inside the window', async () => {
    await joinedDaysAgo(ELDER, 8);
    const first = await runJob(() => runFeedbackAsks());
    expect(first.result).toMatchObject({ due: 1, sent: 1 });
    expect(first.sent[0]).toMatchObject({ to: ELDER, ids: ['fb:love', 'fb:ok', 'fb:dislike'] });
    expect((await runJob(() => runFeedbackAsks())).sent).toEqual([]);

    // Ravi reaches 3 weeks without ever being asked: one ask, covering both.
    await joinedDaysAgo(CHILD, 22);
    await User.updateOne({ waId: CHILD }, { lastInboundAt: new Date(Date.now() - 2 * DAY_MS) });
    expect((await runJob(() => runFeedbackAsks())).result).toMatchObject({ due: 1, skipped: 1 });
    await User.updateOne({ waId: CHILD }, { lastInboundAt: new Date() });
    expect((await runJob(() => runFeedbackAsks())).result).toMatchObject({ sent: 1 });
    expect((await userOf(CHILD)).feedbackAsked).toEqual(['week3', 'week1']);
  });

  it('is erased with "delete my data", with the activity counts', async () => {
    await say(ELDER, 'अभिप्राय');
    await tap(ELDER, 'fb:love');
    await say(ELDER, 'माहिती पुसा');
    await tap(ELDER, 'delete:yes');
    expect(await Feedback.countDocuments()).toBe(0);
    expect(await DailyActivity.countDocuments({ waId: ELDER })).toBe(0);
  });
});
