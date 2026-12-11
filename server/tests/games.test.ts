import { companionReply } from '../src/ai/companion';
import { judgeUkhana } from '../src/ai/judge';
import { soundKey } from '../src/domain/antakshari';
import { claimIsValid, rowNumbers, ticketNumbers } from '../src/domain/tambola';
import { t } from '../src/i18n/messages';
import { GameResult } from '../src/models/GameResult';
import {
  ELDER,
  say,
  setUp,
  speak,
  tap,
  useConversationMocks,
  userOf,
} from './helpers/conversation';
import { useTestDb } from './helpers/db';

// Antakshari, Ukhane and Tambola, played through WhatsApp messages end to end.

jest.mock('../src/whatsapp/client');
jest.mock('../src/ai/sarvam');
jest.mock('../src/ai/companion');
jest.mock('../src/ai/judge');

useTestDb();
useConversationMocks();

beforeEach(() => setUp(ELDER, 'Kamla', 'elder'));

const game = async () => (await userOf(ELDER)).activeGame!;

describe('menu', () => {
  it('lists the new games', async () => {
    const [menu] = await say(ELDER, 'मेनू');
    expect(menu.ids).toEqual(
      expect.arrayContaining(['cmd:antakshari', 'cmd:ukhane', 'cmd:tambola']),
    );
  });
});

describe('antakshari', () => {
  /** A "song" that starts with the letter the bot asked for and ends with `last`. */
  const songFor = (letter: string, last: string) => `${letter} ${last}`;

  it('the bot answers a song with the right letter', async () => {
    const [start] = await say(ELDER, 'अंताक्षरी');
    expect(start.ids).toEqual(['game:stop']);
    const { letter } = await game();
    expect(start.text).toContain(`«${letter}»`);

    // Ends in ण ("n"): the Marathi list has songs starting with न.
    const [reply] = await say(ELDER, songFor(letter!, 'गाणं'));
    expect(reply.text).toContain('+5');
    const after = await game();
    expect(after).toMatchObject({ turns: 1, score: 5 });
    expect(after.letter).not.toBeUndefined();
  });

  it('a wrong letter gets one more try, then the round ends', async () => {
    await tap(ELDER, 'cmd:antakshari');
    const { letter } = await game();
    const wrong = soundKey(letter!)[0] === 'm' ? 'पक्षी उडाला' : 'मस्त गाणं';

    expect((await say(ELDER, wrong))[0].text).toBe(
      t('mr', 'antakshariWrongLetter', { letter: letter! }),
    );
    const end = await say(ELDER, wrong);
    expect(end[0].text).toContain(`«${letter}»`);
    expect(end[1].ids).toEqual(['game:more:antakshari', 'cmd:menu']);
    expect(await GameResult.findOne({ game: 'antakshari' })).toMatchObject({ correct: false });
  });

  it('the player wins when the bot has no song for the letter', async () => {
    await tap(ELDER, 'cmd:antakshari');
    const { letter } = await game();
    const [win] = await say(ELDER, songFor(letter!, 'xerox'));
    expect(win.text).toContain('«X»');
    expect(win.text).toContain('🏆');
    expect((await userOf(ELDER)).points).toBe(15); // 5 for the song + 10 for winning
  });

  it('a one-word message is not taken as a song, and a sung voice note works', async () => {
    await tap(ELDER, 'cmd:antakshari');
    const { letter } = await game();
    expect((await say(ELDER, 'हो'))[0].text).toBe(
      t('mr', 'antakshariTooShort', { letter: letter! }),
    );

    const sung = await speak(ELDER, songFor(letter!, 'गाणं'));
    expect(sung.map((s) => s.kind)).toEqual(['buttons', 'audio']);
  });

  it('"Stop game" keeps the points', async () => {
    await tap(ELDER, 'cmd:antakshari');
    const { letter } = await game();
    await say(ELDER, songFor(letter!, 'गाणं'));
    const [stopped] = await tap(ELDER, 'game:stop');
    expect(stopped.text).toBe(t('mr', 'gameStopped', { score: 5, total: 5 }));
    expect((await userOf(ELDER)).activeGame).toBeFalsy();
  });
});

describe('ukhane', () => {
  const ukhana = 'भाजीत भाजी मेथीची, रमेश माझ्या प्रीतीची';

  it('Claude scores an ukhana, and the score becomes points', async () => {
    const [start] = await say(ELDER, 'उखाणा');
    expect(start.text).toContain('___');

    jest
      .mocked(judgeUkhana)
      .mockResolvedValueOnce({ isUkhana: true, score: 8, comment: 'किती सुंदर!' });
    const [scored] = await say(ELDER, ukhana);
    expect(jest.mocked(judgeUkhana)).toHaveBeenCalledWith(ukhana, 'mr');
    expect(scored.text).toBe(t('mr', 'ukhaneScore', { comment: 'किती सुंदर!', score: 8, total: 8 }));
    expect(await GameResult.findOne({ game: 'ukhane' })).toMatchObject({
      points: 8,
      correct: true,
    });
  });

  it('a message that is not an ukhana gets one more try', async () => {
    await say(ELDER, 'उखाणा');
    jest
      .mocked(judgeUkhana)
      .mockResolvedValue({ isUkhana: false, score: 1, comment: 'उखाणा म्हणजे नाव घेणं!' });

    expect((await say(ELDER, 'आज पाऊस आहे'))[0].text).toContain(
      t('mr', 'ukhaneTryAgain', { comment: '' }).trim(),
    );
    const end = await say(ELDER, 'काय करू');
    expect(end[0].text).toBe('उखाणा म्हणजे नाव घेणं!');
    expect((await userOf(ELDER)).activeGame).toBeFalsy();
  });

  it('if Claude cannot judge, the game waits for the next try', async () => {
    await say(ELDER, 'उखाणा');
    jest.mocked(judgeUkhana).mockResolvedValueOnce(null);
    expect((await say(ELDER, ukhana))[0].text).toBe(t('mr', 'ukhaneNoJudge'));
    expect((await game()).game).toBe('ukhane');
  });
});

describe('tambola', () => {
  /** Taps "Next numbers" until the claim is complete. */
  async function callUntil(claim: Parameters<typeof claimIsValid>[0]) {
    for (let i = 0; i < 20; i++) {
      const g = await game();
      if (claimIsValid(claim, g.ticket!, new Set(g.calls!.slice(0, g.called!)))) return;
      await tap(ELDER, 'tambola:next');
    }
    throw new Error('never completed');
  }

  it('a whole game: ticket, numbers, an early claim, Jaldi Five and Full House', async () => {
    const [start] = await say(ELDER, 'तंबोला');
    expect(start.ids).toEqual(['tambola:next', 'tambola:claim', 'tambola:ticket']);
    const { ticket } = await game();
    for (const n of rowNumbers(ticket!, 0)) expect(start.text).toContain(String(n));

    const [called] = await tap(ELDER, 'tambola:next');
    const { calls } = await game();
    expect(called.text).toContain(calls!.slice(0, 5).join(', '));
    expect((await game()).called).toBe(5);

    expect((await tap(ELDER, 'tambola:claim'))[0]).toMatchObject({
      kind: 'list',
      ids: ['claim:jaldi5', 'claim:top', 'claim:middle', 'claim:bottom', 'claim:full', 'game:stop'],
    });
    const early = await tap(ELDER, 'claim:full');
    expect(early[0].text).toBe(t('mr', 'tambolaClaimTooEarly', { claim: t('mr', 'claimFull') }));

    await callUntil('jaldi5');
    expect((await tap(ELDER, 'claim:jaldi5'))[0].text).toContain('+10');
    expect((await tap(ELDER, 'claim:jaldi5'))[0].text).toBe(
      t('mr', 'tambolaAlreadyClaimed', { claim: t('mr', 'claimJaldi5') }),
    );
    expect((await tap(ELDER, 'tambola:claim'))[0].ids).not.toContain('claim:jaldi5');

    await callUntil('full');
    const [won, again] = await tap(ELDER, 'claim:full');
    expect(won.text).toContain('🏆');
    expect(again.ids).toEqual(['game:more:tambola', 'cmd:menu']);
    expect((await userOf(ELDER)).points).toBe(35);
    expect(await GameResult.findOne({ game: 'tambola' })).toMatchObject({
      correct: true,
      points: 35,
    });
  });

  it('the ticket shows called numbers as cut', async () => {
    await tap(ELDER, 'cmd:tambola');
    await callUntil('jaldi5');
    const g = await game();
    const cut = ticketNumbers(g.ticket!).filter((n) => g.calls!.slice(0, g.called!).includes(n));
    const [shown] = await tap(ELDER, 'tambola:ticket');
    expect(shown.text).toContain(`~${cut[0]}~`);
    expect(shown.text).toContain(`${cut.length}/15`);
  });

  it('typed and spoken words work, and other words go to the chat', async () => {
    await tap(ELDER, 'cmd:tambola');
    await say(ELDER, 'पुढचे नंबर');
    expect((await game()).called).toBe(5);

    const spoken = await speak(ELDER, 'पुढे');
    expect(spoken.map((s) => s.kind)).toEqual(['buttons', 'audio']);
    expect((await game()).called).toBe(10);

    const chat = await say(ELDER, 'आज जेवण छान झालं');
    expect(jest.mocked(companionReply)).toHaveBeenCalled();
    expect(chat[0].text).toBe('छान!');
    expect((await game()).game).toBe('tambola'); // still playing
  });
});

describe('an old game', () => {
  it('is forgotten after 12 hours', async () => {
    await say(ELDER, 'अंताक्षरी');
    const user = await userOf(ELDER);
    user.set('activeGame.startedAt', new Date(Date.now() - 13 * 60 * 60 * 1000));
    await user.save();

    await say(ELDER, 'लग जा गले');
    expect(jest.mocked(companionReply)).toHaveBeenCalled();
  });
});
