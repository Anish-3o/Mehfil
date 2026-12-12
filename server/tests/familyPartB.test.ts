import { judgeUkhana } from '../src/ai/judge';
import { companionReply } from '../src/ai/companion';
import { env } from '../src/config/env';
import { findItem } from '../src/culture/content';
import { runBirthdays } from '../src/features/family/birthday';
import { runInactivityCheck } from '../src/features/family/inactivity';
import { runUkhaneAward } from '../src/features/family/ukhaneVotes';
import { riddleOfTheDay, runDailyRiddle } from '../src/features/games/dailyRiddle';
import { t } from '../src/i18n/messages';
import { Alert } from '../src/models/Alert';
import { Family } from '../src/models/Family';
import { FamilyTambola } from '../src/models/FamilyTambola';
import { GameResult } from '../src/models/GameResult';
import { Ukhana } from '../src/models/Ukhana';
import { User } from '../src/models/User';
import { istDay, istDayAfter } from '../src/utils/istDate';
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

// Stage 2 part B: birthdays, quiet-day alerts, the riddle of the day, ukhane votes and
// family Tambola. Kamla (ELDER) and her son Ravi (CHILD), who joined with the family code.

jest.mock('../src/whatsapp/client');
jest.mock('../src/ai/sarvam');
jest.mock('../src/ai/companion');
jest.mock('../src/ai/judge');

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

const to = (sent: Sent[], waId: string) => sent.filter((s) => s.to === waId);
const lastWrote = (waId: string, daysAgo: number) =>
  User.updateOne({ waId }, { lastInboundAt: new Date(Date.now() - daysAgo * DAY_MS) });

describe('birthdays', () => {
  it('an elder saves their own birthday', async () => {
    const [ask] = await say(ELDER, 'वाढदिवस');
    expect(ask).toMatchObject({ text: t('mr', 'birthdayAsk'), ids: ['bday:cancel'] });

    const [saved] = await say(ELDER, '15/8');
    expect(saved.text).toBe(t('mr', 'birthdaySaved', { date: '15 ऑगस्ट' }));
    expect((await userOf(ELDER)).birthday).toMatchObject({ day: 15, month: 8 });
  });

  it("a family member can save the elder's birthday", async () => {
    const [whose] = await say(CHILD, 'वाढदिवस');
    expect(whose.ids).toEqual([`bday:${CHILD}`, `bday:${ELDER}`]);
    expect((await tap(CHILD, `bday:${ELDER}`))[0].text).toBe(
      t('mr', 'birthdayAskFor', { name: 'Kamla' }),
    );
    const [saved] = await say(CHILD, '२ जानेवारी');
    expect(saved.text).toBe(t('mr', 'birthdaySavedFor', { name: 'Kamla', date: '2 जानेवारी' }));
    expect((await userOf(ELDER)).birthday).toMatchObject({ day: 2, month: 1 });
  });

  it('asks again once, then lets a message that is not a date go to the chat', async () => {
    await say(ELDER, 'वाढदिवस');
    expect((await say(ELDER, 'आठवत नाही'))[0].text).toBe(t('mr', 'birthdayTryAgain'));
    jest.mocked(companionReply).mockClear();
    await say(ELDER, 'आज पाऊस पडतोय');
    expect(jest.mocked(companionReply)).toHaveBeenCalled();
    expect((await userOf(ELDER)).pendingBirthday).toBeFalsy();
  });

  it('on the day: Mehfil wishes the elder, and the family gets a "Send a wish" button', async () => {
    const today = istDay();
    await User.updateOne({ waId: ELDER }, { birthday: { day: today.day, month: today.month } });

    const { result, sent } = await runJob(() => runBirthdays());
    expect(result).toMatchObject({ today: 1, sent: 2 });
    expect(to(sent, ELDER)[0].text).toBe(t('mr', 'birthdayWish', { name: 'Kamla' }));
    expect(to(sent, CHILD)[0]).toMatchObject({
      kind: 'buttons',
      text: t('mr', 'birthdayToday', { name: 'Kamla' }),
      ids: [`relay:${ELDER}`],
    });

    expect((await runJob(() => runBirthdays())).sent).toEqual([]); // not twice
  });

  it("the day before a grandchild's birthday, the elder is told so they can wish first", async () => {
    const tomorrow = istDayAfter(Date.now(), 1);
    await User.updateOne(
      { waId: CHILD },
      { birthday: { day: tomorrow.day, month: tomorrow.month } },
    );

    const { result, sent } = await runJob(() => runBirthdays());
    expect(result).toMatchObject({ tomorrow: 1 });
    expect(sent).toEqual([
      expect.objectContaining({
        to: ELDER,
        text: t('mr', 'birthdayTomorrow', { name: 'Ravi' }),
      }),
    ]);
    // The next day it is the birthday itself, with its own messages.
    const next = await runJob(() => runBirthdays(Date.now() + DAY_MS));
    expect(next.result).toMatchObject({ today: 1 });
  });
});

describe('quiet-day alerts', () => {
  it('tell the family after 3 days and again after 7, once each, then "back" when the elder writes', async () => {
    await lastWrote(ELDER, 3.2);
    const first = await runJob(() => runInactivityCheck());
    expect(first.result).toMatchObject({ alerted: 1, sent: 1 });
    expect(first.sent).toEqual([
      expect.objectContaining({
        to: CHILD,
        text: t('mr', 'inactiveAlert', { name: 'Kamla', days: 3, phone: `+${ELDER}` }),
      }),
    ]);
    expect((await runJob(() => runInactivityCheck())).sent).toEqual([]); // once per level

    await lastWrote(ELDER, 7.5);
    const second = await runJob(() => runInactivityCheck());
    expect(second.sent[0].text).toBe(
      t('mr', 'inactiveAlertWeek', { name: 'Kamla', days: 7, phone: `+${ELDER}` }),
    );
    expect(await Alert.find({ kind: 'inactive' }).sort({ level: 1 })).toMatchObject([
      { level: 1, sent: 1 },
      { level: 2, sent: 1 },
    ]);

    const sent = await say(ELDER, 'नमस्कार');
    expect(to(sent, CHILD)[0].text).toBe(t('mr', 'inactiveBack', { name: 'Kamla' }));
    expect((await userOf(ELDER)).inactivityLevel).toBe(0);
  });

  it('use the alert template when the family is outside the window', async () => {
    await lastWrote(ELDER, 4);
    await lastWrote(CHILD, 2);
    env.USE_TEMPLATES = true;
    try {
      const { sent } = await runJob(() => runInactivityCheck());
      expect(sent).toEqual([
        expect.objectContaining({ kind: 'template', to: CHILD, ids: ['mehfil_alert'] }),
      ]);
    } finally {
      env.USE_TEMPLATES = false;
    }
  });
});

describe('riddle of the day', () => {
  it('everyone gets the same riddle, and the next message answers it', async () => {
    const item = riddleOfTheDay('mr', istDay());
    const { result, sent } = await runJob(() => runDailyRiddle());
    expect(result).toMatchObject({ people: 2, sent: 2 });
    for (const waId of [ELDER, CHILD]) {
      expect(to(sent, waId)[0]).toMatchObject({
        text: t('mr', 'dailyRiddle', { question: item.question }),
        ids: ['game:reveal'],
      });
    }
    const [correct] = await say(ELDER, findItem(item.id)!.answers[0]);
    expect(correct.text).toBe(t('mr', 'correct', { points: 10, total: 10 }));

    expect((await runJob(() => runDailyRiddle())).sent).toEqual([]); // once a day
  });

  it('skips anyone in the middle of a game, and family members outside the window', async () => {
    await say(ELDER, 'अंताक्षरी');
    await lastWrote(CHILD, 2);
    const { result, sent } = await runJob(() => runDailyRiddle());
    expect(result).toMatchObject({ busy: 1, skipped: 1 });
    expect(sent).toEqual([]);
    expect((await userOf(ELDER)).activeGame?.game).toBe('antakshari');
  });
});

describe('ukhane votes', () => {
  const ukhana = 'चांदीच्या ताटात फुलांची रास, रावांचं नाव घेते तुमच्यासाठी खास';

  async function shareOne() {
    const [start] = await say(ELDER, 'उखाणा');
    expect(start.text).toContain(t('mr', 'ukhaneFamilyNote'));
    jest.mocked(judgeUkhana).mockResolvedValueOnce({ isUkhana: true, score: 8, comment: 'छान!' });
    return speak(ELDER, ukhana);
  }

  it('a spoken ukhana goes to the family in the elder’s voice, with star buttons', async () => {
    const sent = await shareOne();
    const { id } = await Ukhana.findOne({ waId: ELDER }).orFail();
    const toChild = to(sent, CHILD);
    expect(toChild.map((s) => s.kind)).toEqual(['buttons', 'audio']);
    expect(toChild[0].text).toBe(t('mr', 'ukhanaForVote', { name: 'Kamla', text: ukhana }));
    expect(toChild[0].ids).toEqual([`vote:${id}:3`, `vote:${id}:2`, `vote:${id}:1`]);
    expect(to(sent, ELDER)[0].text).toContain(t('mr', 'ukhaneShared'));
  });

  it('each star is a point for the elder; voting again changes the vote', async () => {
    await shareOne();
    const { id } = await Ukhana.findOne({ waId: ELDER }).orFail();

    const sent = await tap(CHILD, `vote:${id}:3`);
    expect(to(sent, CHILD)[0].text).toBe(t('mr', 'voteThanks', { name: 'Kamla', stars: '⭐⭐⭐' }));
    expect(to(sent, ELDER)[0].text).toBe(
      t('mr', 'voteReceived', { name: 'Ravi', stars: '⭐⭐⭐' }),
    );
    expect((await userOf(ELDER)).points).toBe(8 + 3);

    const changed = await tap(CHILD, `vote:${id}:1`);
    expect(to(changed, ELDER)).toEqual([]); // no second "you got stars" message
    expect((await userOf(ELDER)).points).toBe(8 + 1);
    expect((await Ukhana.findById(id).orFail()).votes).toHaveLength(1);

    // The points board counts the game score and the star.
    const [board] = await say(CHILD, 'गुण');
    expect(board.text).toContain('Kamla: 9');
  });

  it('nobody can vote for their own ukhana', async () => {
    await shareOne();
    const { id } = await Ukhana.findOne({ waId: ELDER }).orFail();
    expect((await tap(ELDER, `vote:${id}:3`))[0].text).toBe(t('mr', 'voteOwn'));
  });

  it('on Sunday the family hears the best ukhana of the week, once', async () => {
    await shareOne();
    const { id } = await Ukhana.findOne({ waId: ELDER }).orFail();
    await tap(CHILD, `vote:${id}:2`);

    const { result, sent } = await runJob(() => runUkhaneAward());
    expect(result).toMatchObject({ families: 1, sent: 2 });
    const text = t('mr', 'ukhanaWinner', { name: 'Kamla', text: ukhana, stars: 2 });
    expect(to(sent, ELDER)[0].text).toBe(text);
    expect(to(sent, CHILD)[0].text).toBe(text);
    expect((await runJob(() => runUkhaneAward())).sent).toEqual([]);
  });

  it('are erased with "delete my data"', async () => {
    await shareOne();
    await say(ELDER, 'माहिती पुसा');
    await tap(ELDER, 'delete:yes');
    expect(await Ukhana.countDocuments()).toBe(0);
  });
});

describe('family Tambola', () => {
  async function startFamilyGame() {
    const [choose] = await say(ELDER, 'तंबोला');
    expect(choose.ids).toEqual(['ft:solo', 'ft:new']);
    const created = await tap(ELDER, 'ft:new');
    const room = await FamilyTambola.findOne().orFail();
    return { created, room };
  }

  it('the host invites the family, who join with one tap', async () => {
    const { created, room } = await startFamilyGame();
    expect(to(created, CHILD)[0]).toMatchObject({
      text: t('mr', 'ftInvite', { host: 'Kamla' }),
      ids: [`ft:join:${room.id}`],
    });
    expect(to(created, ELDER)[0].ids).toEqual(['ft:next', 'ft:claim', 'ft:ticket']);
    expect(to(created, ELDER)[0].text).toContain('Ravi');

    const joined = await tap(CHILD, `ft:join:${room.id}`);
    expect(to(joined, CHILD)[0].ids).toEqual(['ft:claim', 'ft:ticket']);
    expect(to(joined, ELDER)[0].text).toBe(t('mr', 'ftPlayerJoined', { name: 'Ravi', count: 2 }));
    expect((await FamilyTambola.findById(room.id).orFail()).players).toHaveLength(2);

    // "तंबोला" while a family game is on offers to join it.
    await tap(CHILD, 'ft:stop'); // leave first
    expect((await say(CHILD, 'तंबोला'))[0].ids).toEqual([`ft:join:${room.id}`, 'ft:solo']);
  });

  it('only the host calls numbers, and every player gets them at once', async () => {
    const { room } = await startFamilyGame();
    await tap(CHILD, `ft:join:${room.id}`);

    expect((await tap(CHILD, 'ft:next'))[0].text).toBe(t('mr', 'ftOnlyHost', { host: 'Kamla' }));
    const called = await tap(ELDER, 'ft:next');
    const numbers = (await FamilyTambola.findById(room.id).orFail()).calls.slice(0, 5).join(', ');
    for (const waId of [ELDER, CHILD]) {
      expect(to(called, waId)[0].text).toContain(t('mr', 'tambolaCalled', { numbers }));
    }
    // Words work too.
    expect(to(await say(ELDER, 'पुढचे नंबर'), CHILD)).toHaveLength(1);
  });

  it('each prize goes to whoever claims it first; Full House ends the game for all', async () => {
    const { room } = await startFamilyGame();
    await tap(CHILD, `ft:join:${room.id}`);
    expect((await tap(CHILD, 'ft:claim:jaldi5'))[0].text).toBe(
      t('mr', 'tambolaClaimTooEarly', { claim: t('mr', 'claimJaldi5') }),
    );
    await FamilyTambola.updateOne({ _id: room._id }, { called: 90, status: 'playing' });

    const won = await tap(CHILD, 'ft:claim:jaldi5');
    expect(to(won, CHILD)[0].text).toBe(
      t('mr', 'tambolaClaimOk', { claim: t('mr', 'claimJaldi5'), points: 10 }),
    );
    expect(to(won, ELDER)[0].text).toBe(
      t('mr', 'ftWinner', { name: 'Ravi', claim: t('mr', 'claimJaldi5'), points: 10 }),
    );
    expect((await tap(ELDER, 'ft:claim:jaldi5'))[0].text).toBe(
      t('mr', 'ftAlreadyWon', { name: 'Ravi', claim: t('mr', 'claimJaldi5') }),
    );
    expect((await tap(ELDER, 'ft:claim'))[0].ids).not.toContain('ft:claim:jaldi5');

    const full = await tap(ELDER, 'ft:claim:full');
    for (const waId of [ELDER, CHILD]) {
      const last = to(full, waId).at(-1)!;
      expect(last.text).toContain(t('mr', 'ftOver'));
      expect(last.text).toContain(`🏆 ${t('mr', 'claimFull')}: Kamla`);
      expect(last.ids).toEqual(['cmd:tambola', 'cmd:menu']);
    }
    expect((await userOf(ELDER)).activeGame).toBeFalsy();
    expect((await userOf(CHILD)).activeGame).toBeFalsy();
    expect(await GameResult.find({ game: 'ftambola' }).sort({ points: 1 })).toMatchObject([
      { waId: CHILD, points: 10 },
      { waId: ELDER, points: 25 },
    ]);
    expect((await tap(CHILD, 'ft:next'))[0].kind).toBe('list'); // old button: just the menu
  });

  it('the host can end the game for everyone', async () => {
    const { room } = await startFamilyGame();
    await tap(CHILD, `ft:join:${room.id}`);
    await tap(ELDER, 'ft:stop');
    expect((await FamilyTambola.findById(room.id).orFail()).status).toBe('over');
    expect((await tap(CHILD, `ft:join:${room.id}`))[0].text).toBe(t('mr', 'ftEnded'));
  });
});
