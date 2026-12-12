import request from 'supertest';
import { createApp } from '../src/app';
import { inWindow } from '../src/bot/notify';
import { QUESTIONS } from '../src/culture/questions';
import { overallMood, pulseStatus, type DayActivity } from '../src/domain/pulse';
import { runBirthdays } from '../src/features/family/birthday';
import { runInactivityCheck } from '../src/features/family/inactivity';
import { runEveningPulse } from '../src/features/family/pulse';
import { runWeeklyQuestion } from '../src/features/family/question';
import { runUkhaneAward } from '../src/features/family/ukhaneVotes';
import { runDailyRiddle } from '../src/features/games/dailyRiddle';
import { runFeedbackAsks } from '../src/features/pilot/feedback';
import { runRenewalReminders } from '../src/features/billing/subscribe';
import { runFestivals } from '../src/features/family/festivals';
import { runYearReview } from '../src/features/family/yearReview';
import { runVoicePrompt } from '../src/features/voice';
import { runCapsules } from '../src/features/voice/capsule';
import { LANGUAGES } from '../src/i18n/messages';
import type { UserDoc } from '../src/models/User';
import { sendTemplate } from '../src/whatsapp/client';

jest.mock('../src/features/family/pulse', () => ({ runEveningPulse: jest.fn() }));
jest.mock('../src/features/family/question', () => ({ runWeeklyQuestion: jest.fn() }));
jest.mock('../src/features/family/birthday', () => ({ runBirthdays: jest.fn() }));
jest.mock('../src/features/family/inactivity', () => ({ runInactivityCheck: jest.fn() }));
jest.mock('../src/features/family/ukhaneVotes', () => ({ runUkhaneAward: jest.fn() }));
jest.mock('../src/features/games/dailyRiddle', () => ({ runDailyRiddle: jest.fn() }));
jest.mock('../src/features/pilot/feedback', () => ({ runFeedbackAsks: jest.fn() }));
jest.mock('../src/features/family/festivals', () => ({ runFestivals: jest.fn() }));
jest.mock('../src/features/family/yearReview', () => ({
  runYearReview: jest.fn(),
  yearCommand: jest.fn(),
}));
jest.mock('../src/features/billing/subscribe', () => ({
  runRenewalReminders: jest.fn(),
  planCommand: jest.fn(),
  payButton: jest.fn().mockResolvedValue(null),
}));
jest.mock('../src/features/voice', () => ({ runVoicePrompt: jest.fn() }));
jest.mock('../src/features/voice/capsule', () => ({ runCapsules: jest.fn() }));

const HOUR = 60 * 60 * 1000;
const now = Date.UTC(2026, 11, 11, 15);
const day = (overrides: Partial<DayActivity>): DayActivity => ({
  chats: 3,
  games: 1,
  points: 10,
  moods: ['good'],
  concerns: 0,
  notes: [],
  lastInboundAt: new Date(now - 2 * HOUR),
  ...overrides,
});

describe('pulse status', () => {
  it('is green on an ordinary good day', () => {
    expect(pulseStatus(day({}), now)).toEqual({ status: 'green', reason: 'ok' });
  });

  it('is yellow when quiet today or low', () => {
    expect(pulseStatus(day({ lastInboundAt: new Date(now - 30 * HOUR) }), now).reason).toBe(
      'quiet',
    );
    expect(pulseStatus(day({ moods: ['good', 'low'] }), now)).toEqual({
      status: 'yellow',
      reason: 'low',
    });
  });

  it('is red for a worry or two silent days, worry first', () => {
    expect(pulseStatus(day({ concerns: 1 }), now)).toEqual({ status: 'red', reason: 'concern' });
    expect(pulseStatus(day({ lastInboundAt: new Date(now - 50 * HOUR) }), now).reason).toBe(
      'silent',
    );
    expect(pulseStatus(day({ lastInboundAt: null }), now).reason).toBe('silent');
    expect(pulseStatus(day({ concerns: 1, lastInboundAt: null }), now).reason).toBe('concern');
  });

  it('sums up the mood', () => {
    expect(overallMood(['good', 'okay'])).toBe('good');
    expect(overallMood(['good', 'low'])).toBe('low');
    expect(overallMood(['okay'])).toBe('okay');
    expect(overallMood([])).toBeNull();
  });
});

describe('24-hour window', () => {
  const user = (hoursAgo: number | null) =>
    ({ lastInboundAt: hoursAgo === null ? undefined : new Date(now - hoursAgo * HOUR) }) as UserDoc;

  it('is open for a while after the person last wrote', () => {
    expect(inWindow(user(1), now)).toBe(true);
    expect(inWindow(user(23), now)).toBe(true);
    expect(inWindow(user(23.9), now)).toBe(false); // a safety margin before 24 h
    expect(inWindow(user(null), now)).toBe(false);
  });
});

describe('sendTemplate', () => {
  it('sends the template with flattened parameters', async () => {
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response('{}', { status: 200 }));
    await sendTemplate('919800000002', 'mehfil_update', 'mr', ['Ravi', 'line one\nline two']);

    const body = JSON.parse(fetchMock.mock.calls[0][1]!.body as string);
    expect(body).toMatchObject({
      to: '919800000002',
      type: 'template',
      template: {
        name: 'mehfil_update',
        language: { code: 'mr' },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: 'Ravi' },
              { type: 'text', text: 'line one · line two' },
            ],
          },
        ],
      },
    });
    fetchMock.mockRestore();
  });
});

describe('questions', () => {
  it('are written in every language, with unique ids', () => {
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
    for (const q of QUESTIONS)
      for (const lang of LANGUAGES) expect(q.text[lang].length).toBeGreaterThan(10);
  });
});

describe('cron routes', () => {
  const app = createApp();
  beforeEach(() => jest.spyOn(console, 'log').mockImplementation(() => undefined));
  const auth = `Bearer ${process.env.CRON_SECRET}`;

  it('refuse a missing or wrong secret', async () => {
    await request(app).get('/api/cron/evening').expect(401);
    await request(app).get('/api/cron/evening').set('Authorization', 'Bearer wrong').expect(401);
    expect(runEveningPulse).not.toHaveBeenCalled();
  });

  it('run the jobs and report what was sent', async () => {
    jest
      .mocked(runEveningPulse)
      .mockResolvedValue({ elders: 2, sent: 3, templated: 0, skipped: 1, failed: 0 });
    jest
      .mocked(runWeeklyQuestion)
      .mockResolvedValue({ elders: 2, sent: 2, templated: 0, skipped: 0, failed: 0 });

    const evening = await request(app)
      .get('/api/cron/evening')
      .set('Authorization', auth)
      .expect(200);
    expect(evening.body).toEqual({
      ok: true,
      elders: 2,
      sent: 3,
      templated: 0,
      skipped: 1,
      failed: 0,
    });
    jest
      .mocked(runUkhaneAward)
      .mockResolvedValue({ families: 1, sent: 2, templated: 0, skipped: 0, failed: 0 });
    const weekly = await request(app)
      .post('/api/cron/weekly')
      .set('Authorization', auth)
      .expect(200);
    expect(runWeeklyQuestion).toHaveBeenCalled();
    expect(weekly.body).toMatchObject({ elders: 2, ukhane: { families: 1 } });
  });

  it('run every morning part, even when one of them fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const counts = { sent: 1, templated: 0, skipped: 0, failed: 0 };
    jest.mocked(runBirthdays).mockRejectedValue(new Error('database down'));
    jest.mocked(runDailyRiddle).mockResolvedValue({ people: 3, busy: 0, ...counts });
    jest.mocked(runInactivityCheck).mockResolvedValue({ elders: 1, alerted: 0, ...counts });
    jest.mocked(runFeedbackAsks).mockResolvedValue({ due: 0, ...counts });
    jest.mocked(runRenewalReminders).mockResolvedValue({ families: 0 });
    jest.mocked(runFestivals).mockResolvedValue({ festival: null });
    jest.mocked(runYearReview).mockResolvedValue({ people: 0 });
    jest.mocked(runCapsules).mockResolvedValue({ due: 0, opened: 0, ...counts });
    jest.mocked(runVoicePrompt).mockResolvedValue({ elders: 0 });

    const morning = await request(app)
      .get('/api/cron/morning')
      .set('Authorization', auth)
      .expect(200);
    expect(morning.body).toEqual({
      ok: true,
      birthdays: { error: 'database down' },
      capsules: { due: 0, opened: 0, ...counts },
      voicePrompt: { elders: 0 },
      riddle: { people: 3, busy: 0, ...counts },
      inactivity: { elders: 1, alerted: 0, ...counts },
      feedback: { due: 0, ...counts },
      renewals: { families: 0 },
      festival: { festival: null },
      yearReview: { people: 0 },
    });
  });
});
