import { matchCommand } from '../src/bot/commands';
import { env } from '../src/config/env';
import { FESTIVALS, festivalOn } from '../src/culture/festivals';
import { runFestivals } from '../src/features/family/festivals';
import { LANGUAGES } from '../src/i18n/messages';
import { Family } from '../src/models/Family';
import {
  CHILD,
  ELDER,
  runJob,
  say,
  setUp,
  tap,
  useConversationMocks,
  userOf,
} from './helpers/conversation';
import { useTestDb } from './helpers/db';

// Stage 6 part B: the festival calendar and the privacy summary.

jest.mock('../src/whatsapp/client');
jest.mock('../src/ai/sarvam');
jest.mock('../src/ai/companion');

useTestDb();
useConversationMocks();

const saved = { ...env };
afterEach(() => {
  Object.assign(env, saved);
});

/** 8 am IST on a day key. */
const morningOf = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d, 2, 30);
};

describe('festival calendar', () => {
  it('has dates in order, buttons that fit and commands that exist', () => {
    for (const festival of FESTIVALS) {
      expect([...festival.dates].sort()).toEqual(festival.dates);
      for (const date of festival.dates) expect(date).toMatch(/^20\d\d-\d\d-\d\d$/);
      expect(festival.activities.length).toBeLessThanOrEqual(3);
      for (const act of festival.activities) {
        expect(matchCommand(undefined, `cmd:${act.command}`)).not.toBeNull();
        for (const lang of LANGUAGES) {
          expect(act.label[lang].length).toBeLessThanOrEqual(20);
          expect(festival.greeting[lang]).toBeTruthy();
        }
      }
    }
  });

  it('finds the festival on its day', () => {
    expect(festivalOn('2027-09-04')?.id).toBe('ganeshotsav');
    expect(festivalOn('2027-09-05')).toBeUndefined();
  });

  describe('greetings', () => {
    beforeEach(async () => {
      await setUp(ELDER, 'Kamla', 'elder');
      const { code } = await Family.findById((await userOf(ELDER)).familyId).orFail();
      await say(CHILD, `JOIN ${code}`);
      await tap(CHILD, 'lang:mr');
      await tap(CHILD, 'consent:yes');
      await say(CHILD, 'Ravi');
    });

    it('greet everyone once on the day, with things to do', async () => {
      const { result, sent } = await runJob(() => runFestivals(morningOf('2027-10-29')));
      expect(result).toMatchObject({ festival: 'diwali', people: 2, sent: 2 });
      expect(sent.map((s) => s.to).sort()).toEqual([ELDER, CHILD].sort());
      expect(sent[0].text).toContain('दीपावली');
      expect(sent[0].ids).toEqual(['cmd:recipe', 'cmd:message']);
      expect((await runJob(() => runFestivals(morningOf('2027-10-29')))).sent).toHaveLength(0);
    });

    it('send nothing on other days', async () => {
      const { result, sent } = await runJob(() => runFestivals(morningOf('2027-10-30')));
      expect(result).toEqual({ festival: null });
      expect(sent).toHaveLength(0);
    });
  });
});

describe('privacy', () => {
  it('can be asked before agreeing, during setup', async () => {
    await say(ELDER, 'नमस्कार');
    await tap(ELDER, 'lang:mr');
    const [reply] = await say(ELDER, 'गोपनीयता');
    expect(reply.text).toContain('माहिती पुसा');
    expect((await userOf(ELDER)).step).toBe('consent');
  });

  it('is in the More menu, with a link to the full policy', async () => {
    env.PUBLIC_URL = 'https://mehfil.example/';
    await setUp(ELDER, 'Kamla', 'elder');
    expect((await tap(ELDER, 'cmd:more'))[0].ids).toContain('cmd:privacy');
    const [reply] = await tap(ELDER, 'cmd:privacy');
    expect(reply.text).toContain('https://mehfil.example/privacy');
  });
});
