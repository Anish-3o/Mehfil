import { companionReply } from '../src/ai/companion';
import { env } from '../src/config/env';
import { QUESTIONS } from '../src/culture/questions';
import { runEveningPulse } from '../src/features/family/pulse';
import { runWeeklyQuestion } from '../src/features/family/question';
import { t } from '../src/i18n/messages';
import { Alert } from '../src/models/Alert';
import { Family } from '../src/models/Family';
import { GameResult } from '../src/models/GameResult';
import { Story } from '../src/models/Story';
import { User } from '../src/models/User';
import {
  CHILD,
  ELDER,
  runJob,
  say,
  setUp,
  SIBLING,
  speak,
  tap,
  useConversationMocks,
  userOf,
  type Sent,
} from './helpers/conversation';
import { useTestDb } from './helpers/db';

// Stage 2: Family Pulse, family messages, the weekly question, points and SOS.
// Kamla (ELDER) and her son Ravi (CHILD), who joined with the family code.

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

const to = (sent: Sent[], waId: string) => sent.filter((s) => s.to === waId);
const lastWrote = (waId: string, daysAgo: number) =>
  User.updateOne({ waId }, { lastInboundAt: new Date(Date.now() - daysAgo * DAY_MS) });

async function withTemplates(run: () => Promise<void>) {
  env.USE_TEMPLATES = true;
  try {
    await run();
  } finally {
    env.USE_TEMPLATES = false;
  }
}

describe('Family Pulse', () => {
  it('sends the family an evening card about the elder, once', async () => {
    jest.mocked(companionReply).mockResolvedValue({
      reply: 'मी आहे ना!',
      mood: 'low',
      concern: false,
      note: 'feels lonely',
    });
    await say(ELDER, 'आज एकटं वाटतंय');
    await GameResult.create({
      waId: ELDER,
      game: 'kodi',
      itemId: 'mr-kodi-1',
      correct: true,
      attempts: 1,
      points: 10,
    });

    const { result, sent } = await runJob(() => runEveningPulse());
    expect(result).toMatchObject({ elders: 1, sent: 1, skipped: 0 });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ kind: 'buttons', to: CHILD, ids: [`relay:${ELDER}`] });
    expect(sent[0].text).toContain('Kamla');
    expect(sent[0].text).toContain(`🟡 ${t('mr', 'pulseLow')}`);
    expect(sent[0].text).toContain(t('mr', 'pulseActivity', { chats: 1, games: 1, points: 10 }));
    expect(sent[0].text).toContain('feels lonely');

    expect((await runEveningPulse()).elders).toBe(0); // not twice the same evening
  });

  it('is green on a happy day', async () => {
    jest
      .mocked(companionReply)
      .mockResolvedValue({ reply: 'वा!', mood: 'good', concern: false, note: '' });
    await say(ELDER, 'आज नातू आला होता');
    const { sent } = await runJob(() => runEveningPulse());
    expect(sent[0].text).toContain(`🟢 ${t('mr', 'pulseOk')}`);
    expect(sent[0].text).toContain(t('mr', 'moodGood'));
  });

  it('is red when a worry was mentioned', async () => {
    jest.mocked(companionReply).mockResolvedValue({
      reply: 'डॉक्टरांना दाखवा',
      mood: 'low',
      concern: true,
      note: 'mentioned chest pain',
    });
    await say(ELDER, 'छातीत दुखतंय');
    const { sent } = await runJob(() => runEveningPulse());
    expect(sent[0].text).toContain(`🔴 ${t('mr', 'pulseConcern')}`);
    expect(sent[0].text).toContain('mentioned chest pain');
  });

  it('is red after two silent days', async () => {
    await lastWrote(ELDER, 3);
    const { sent } = await runJob(() => runEveningPulse());
    expect(sent[0].text).toContain(`🔴 ${t('mr', 'pulseSilent')}`);
  });

  it('outside the 24-hour window: skipped, or a template once templates are on', async () => {
    await lastWrote(CHILD, 2);
    const first = await runJob(() => runEveningPulse());
    expect(first.result).toMatchObject({ sent: 0, skipped: 1 });
    expect(first.sent).toEqual([]);

    await User.updateOne({ waId: ELDER }, { $unset: { lastPulseAt: 1 } });
    await withTemplates(async () => {
      const { result, sent } = await runJob(() => runEveningPulse());
      expect(result).toMatchObject({ templated: 1 });
      expect(sent).toEqual([
        expect.objectContaining({ kind: 'template', to: CHILD, ids: ['mehfil_update'] }),
      ]);
      expect(sent[0].text).toMatch(/^Ravi \| Kamla/);
    });
  });
});

describe('family messages', () => {
  it('a good-night message goes to the elder, with a reply button', async () => {
    const [ask] = await tap(CHILD, `relay:${ELDER}`);
    expect(ask).toMatchObject({ kind: 'buttons', ids: ['relay:cancel'] });
    expect(ask.text).toContain('Kamla');

    const sent = await say(CHILD, 'शुभ रात्री आई, उद्या भेटू');
    const [toElder] = to(sent, ELDER);
    expect(toElder).toMatchObject({ kind: 'buttons', ids: [`relay:${CHILD}`] });
    expect(toElder.text).toBe(
      t('mr', 'relayMessage', { from: 'Ravi', text: 'शुभ रात्री आई, उद्या भेटू' }),
    );
    expect(to(sent, CHILD)[0].text).toBe(t('mr', 'relaySent', { names: 'Kamla' }));
    expect((await userOf(CHILD)).relay).toBeFalsy();
  });

  it('a voice message is passed on as a recording too', async () => {
    expect((await say(ELDER, 'संदेश'))[0].text).toContain('Ravi');
    const sent = await speak(ELDER, 'बाळा जेवलास का');
    expect(to(sent, CHILD).map((s) => s.kind)).toEqual(['buttons', 'audio']);
    expect(to(sent, CHILD)[0].text).toContain('बाळा जेवलास का');
  });

  it('says honestly when WhatsApp will not let the message through', async () => {
    await lastWrote(ELDER, 2);
    await tap(CHILD, `relay:${ELDER}`);
    const sent = await say(CHILD, 'आई फोन उचल');
    expect(to(sent, ELDER)).toEqual([]);
    expect(to(sent, CHILD)[0].text).toBe(t('mr', 'relayMissed', { names: 'Kamla' }));
  });

  it('can be cancelled, and any command cancels it too', async () => {
    await tap(CHILD, `relay:${ELDER}`);
    expect((await tap(CHILD, 'relay:cancel'))[0].text).toBe(t('mr', 'relayCancelled'));

    await tap(CHILD, `relay:${ELDER}`);
    const game = await say(CHILD, 'कोडे');
    expect(game[0].ids).toEqual(['game:reveal']);
    expect((await userOf(CHILD)).relay).toBeFalsy();
  });

  it('cannot reach someone outside the family', async () => {
    const [reply] = await tap(CHILD, 'relay:919999999999');
    expect(reply.kind).toBe('list'); // just the menu
  });
});

describe('weekly question', () => {
  it('asks the elder, and shares a voice answer with the family', async () => {
    const asked = await runJob(() => runWeeklyQuestion());
    expect(asked.result).toMatchObject({ elders: 1, sent: 1 });
    expect(asked.sent[0]).toMatchObject({ kind: 'text', to: ELDER });
    expect(asked.sent[0].text).toContain(QUESTIONS[0].text.mr);

    const sent = await speak(ELDER, 'माझी पहिली नोकरी पोस्टात होती');
    const toChild = to(sent, CHILD);
    expect(toChild.map((s) => s.kind)).toEqual(['buttons', 'audio']);
    expect(toChild[0].text).toContain(QUESTIONS[0].text.mr);
    expect(toChild[0].text).toContain('माझी पहिली नोकरी पोस्टात होती');
    expect(toChild[0].ids).toEqual([`relay:${ELDER}`]);
    expect(to(sent, ELDER)[0].text).toBe(t('mr', 'answerThanks'));

    expect(await Story.findOne({ waId: ELDER })).toMatchObject({
      questionId: QUESTIONS[0].id,
      viaVoice: true,
    });
    expect((await userOf(ELDER)).pendingQuestion).toBeFalsy();
  });

  it('a short reply is just chat, and the question waits', async () => {
    await runWeeklyQuestion();
    await say(ELDER, 'हो');
    expect(jest.mocked(companionReply)).toHaveBeenCalled();
    expect((await userOf(ELDER)).pendingQuestion?.id).toBe(QUESTIONS[0].id);
  });

  it('elders can ask for a question any time; family members hear how it works', async () => {
    expect((await say(ELDER, 'प्रश्न'))[0].text).toContain(QUESTIONS[0].text.mr);
    expect((await say(ELDER, 'प्रश्न'))[0].text).toContain(QUESTIONS[1].text.mr); // a new one
    expect((await say(CHILD, 'प्रश्न'))[0].text).toBe(
      t('mr', 'questionForFamily', { elders: 'Kamla' }),
    );
  });
});

describe('points and menus', () => {
  it('shows the family points board for the week', async () => {
    expect((await say(CHILD, 'गुण'))[0].text).toBe(t('mr', 'leaderboardEmpty'));

    const result = { game: 'kodi', itemId: 'x', correct: true, attempts: 1 };
    await GameResult.create({ ...result, waId: ELDER, points: 25 });
    await GameResult.create({ ...result, waId: CHILD, points: 10 });
    await GameResult.create({
      ...result,
      waId: CHILD,
      points: 99,
      createdAt: new Date(Date.now() - 8 * DAY_MS),
    });

    const [board] = await say(CHILD, 'गुण');
    expect(board.text).toContain('🥇 Kamla: 25');
    expect(board.text).toContain(`🥈 Ravi (${t('mr', 'you')}): 10`);
  });

  it('elders see the memory question in their menu; family members see "add a parent" under More', async () => {
    const [elderMenu] = await say(ELDER, 'मेनू');
    expect(elderMenu.ids).toEqual(
      expect.arrayContaining(['cmd:question', 'cmd:message', 'cmd:points', 'cmd:more']),
    );
    expect(elderMenu.ids.length).toBeLessThanOrEqual(10);
    expect((await say(CHILD, 'मेनू'))[0].ids).not.toContain('cmd:question');
    expect((await tap(CHILD, 'cmd:more'))[0].ids).toContain('cmd:add');
    expect((await tap(ELDER, 'cmd:more'))[0].ids).not.toContain('cmd:add');
  });
});

describe('SOS', () => {
  it('alerts the family at once with the number to call', async () => {
    const sent = await say(ELDER, 'वाचवा');
    expect(to(sent, CHILD)[0].text).toBe(
      t('mr', 'sosAlert', { name: 'Kamla', phone: `+${ELDER}` }),
    );
    expect(to(sent, ELDER)[0].text).toBe(t('mr', 'sosSent', { count: 1 }));
    expect(await Alert.findOne({ waId: ELDER })).toMatchObject({ kind: 'sos', sent: 1 });
  });

  it('uses the alert template when the family is outside the window', async () => {
    await lastWrote(CHILD, 2);
    await withTemplates(async () => {
      const sent = await say(ELDER, 'SOS');
      expect(to(sent, CHILD)).toEqual([
        expect.objectContaining({ kind: 'template', ids: ['mehfil_alert'] }),
      ]);
    });
  });

  it('tells the elder to call 112 when nobody can be reached', async () => {
    await lastWrote(CHILD, 2);
    expect(to(await say(ELDER, 'emergency'), ELDER)[0].text).toBe(t('mr', 'sosNotReached'));

    await setUp(SIBLING, 'Sunil', 'elder'); // alone in a new family
    expect((await say(SIBLING, 'बचाओ'))[0].text).toBe(t('mr', 'sosNoFamily'));
  });
});

describe('SOS before setup is finished', () => {
  it('works for a parent added by family who has not said yes yet', async () => {
    await say(CHILD, 'मेनू');
    await tap(CHILD, 'cmd:add');
    await say(CHILD, 'बाबा');
    await say(CHILD, '9800000003'); // SIBLING's number: added as an invited elder

    const sent = await say(SIBLING, 'वाचवा');
    expect(to(sent, CHILD)[0].text).toBe(
      t('mr', 'sosAlert', { name: 'बाबा', phone: `+${SIBLING}` }),
    );
  });
});
