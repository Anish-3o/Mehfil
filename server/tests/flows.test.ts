import { companionReply } from '../src/ai/companion';
import { synthesize, transcribe, isSarvamConfigured } from '../src/ai/sarvam';
import { handleMessage } from '../src/bot/handleMessage';
import { findItem } from '../src/culture/content';
import { t } from '../src/i18n/messages';
import { ChatTurn } from '../src/models/ChatTurn';
import { Family } from '../src/models/Family';
import { GameResult } from '../src/models/GameResult';
import { MoodNote } from '../src/models/MoodNote';
import { User } from '../src/models/User';
import { downloadMedia, sendAudio, sendButtons, sendList, sendText } from '../src/whatsapp/client';
import { useTestDb } from './helpers/db';

// Whole conversations, message by message, against a real (in-memory) database.
// WhatsApp, Sarvam and Claude are mocked; everything else is the real code.

jest.mock('../src/whatsapp/client');
jest.mock('../src/ai/sarvam');
jest.mock('../src/ai/companion');

useTestDb();

const ELDER = '919800000001';
const CHILD = '919800000002';
const SIBLING = '919800000003';

beforeEach(() => {
  jest.mocked(isSarvamConfigured).mockReturnValue(true);
  jest.mocked(downloadMedia).mockResolvedValue({ data: Buffer.from('ogg'), mimeType: 'audio/ogg' });
  jest.mocked(synthesize).mockResolvedValue(Buffer.from('mp3'));
  jest.mocked(companionReply).mockResolvedValue({
    reply: 'छान!',
    mood: null,
    concern: false,
    note: '',
  });
});

// ---- helpers ----

interface Sent {
  kind: 'text' | 'buttons' | 'list' | 'audio';
  to: string;
  text: string;
  /** Button or list-row ids. */
  ids: string[];
}

/** Everything sent since the last message, in the order it was sent. */
function outbox(): Sent[] {
  const all: { order: number; sent: Sent }[] = [];
  const add = <A extends unknown[]>(mock: jest.Mock<unknown, A>, toSent: (args: A) => Sent) =>
    mock.mock.calls.forEach((args, i) =>
      all.push({ order: mock.mock.invocationCallOrder[i], sent: toSent(args) }),
    );
  add(jest.mocked(sendText) as never, ([to, text]: [string, string]) => ({
    kind: 'text',
    to,
    text,
    ids: [],
  }));
  add(
    jest.mocked(sendButtons) as never,
    ([to, text, buttons]: [string, string, { id: string }[]]) => ({
      kind: 'buttons',
      to,
      text,
      ids: buttons.map((b) => b.id),
    }),
  );
  add(
    jest.mocked(sendList) as never,
    ([to, text, , rows]: [string, string, string, { id: string }[]]) => ({
      kind: 'list',
      to,
      text,
      ids: rows.map((r) => r.id),
    }),
  );
  add(jest.mocked(sendAudio) as never, ([to]: [string]) => ({
    kind: 'audio',
    to,
    text: '',
    ids: [],
  }));
  return all.sort((a, b) => a.order - b.order).map((x) => x.sent);
}

let messageNo = 0;

async function deliver(msg: Parameters<typeof handleMessage>[0]): Promise<Sent[]> {
  jest.clearAllMocks(); // forget earlier calls; the mocked return values stay
  await handleMessage(msg);
  return outbox();
}

const say = (waId: string, text: string) =>
  deliver({ id: `wamid.${++messageNo}`, waId, type: 'text', text });

const tap = (waId: string, buttonId: string, title = 'button') =>
  deliver({ id: `wamid.${++messageNo}`, waId, type: 'text', text: title, buttonId });

const speak = (waId: string, transcript: string) => {
  jest.mocked(transcribe).mockResolvedValueOnce(transcript);
  return deliver({ id: `wamid.${++messageNo}`, waId, type: 'audio', mediaId: 'MEDIA_1' });
};

/** Sets up a person from their first message to the end of setup. */
async function setUp(waId: string, name: string, role: 'elder' | 'family', lang = 'mr') {
  await say(waId, 'नमस्कार');
  await tap(waId, `lang:${lang}`);
  await tap(waId, 'consent:yes');
  await say(waId, name);
  return tap(waId, `role:${role}`);
}

const userOf = (waId: string) => User.findOne({ waId }).orFail();

// ---- the conversations ----

describe('setup', () => {
  it('an elder chooses Marathi, agrees, gives a name and gets a family code', async () => {
    const first = await say(ELDER, 'नमस्कार');
    expect(first).toHaveLength(1);
    expect(first[0]).toMatchObject({ kind: 'buttons', ids: ['lang:mr', 'lang:hi', 'lang:en'] });

    expect((await tap(ELDER, 'lang:mr', 'मराठी'))[0]).toMatchObject({
      kind: 'buttons',
      ids: ['consent:yes', 'consent:no'],
    });
    expect(await tap(ELDER, 'consent:yes')).toEqual([
      expect.objectContaining({ kind: 'text', text: t('mr', 'askName') }),
    ]);
    expect((await say(ELDER, 'कमला'))[0].ids).toEqual(['role:elder', 'role:family']);

    const done = await tap(ELDER, 'role:elder');
    const user = await userOf(ELDER);
    const family = await Family.findById(user.familyId).orFail();
    expect(user).toMatchObject({ step: 'done', role: 'elder', name: 'कमला', language: 'mr' });
    expect(user.consentAt).toBeInstanceOf(Date);
    expect(done[0].text).toContain(family.code);
    expect(done[1].kind).toBe('list');
    expect(done[1].ids).toContain('cmd:kodi');
    expect(done[1].ids).not.toContain('cmd:add'); // only family members add parents
  });

  it('typed answers work as well as buttons', async () => {
    await say(ELDER, 'hi');
    await say(ELDER, 'Marathi');
    await say(ELDER, 'हो');
    await say(ELDER, 'Kamla');
    await say(ELDER, 'माझ्यासाठी');
    expect(await userOf(ELDER)).toMatchObject({ step: 'done', role: 'elder' });
  });

  it('saying no to consent stores nothing more and asks again', async () => {
    await say(ELDER, 'नमस्कार');
    await tap(ELDER, 'lang:mr');
    const reply = await tap(ELDER, 'consent:no');
    expect(reply[0]).toMatchObject({
      text: t('mr', 'consentDeclined'),
      ids: ['consent:yes', 'consent:no'],
    });
    expect(await userOf(ELDER)).toMatchObject({ step: 'consent', consentAt: undefined });
  });
});

describe('families', () => {
  it('a son adds his mother, and she is welcomed when she first writes', async () => {
    expect(await setUp(CHILD, 'Ravi', 'family')).toEqual([
      expect.objectContaining({ text: t('mr', 'askElderName') }),
    ]);
    expect((await say(CHILD, 'आई'))[0].text).toBe(t('mr', 'askElderPhone', { elder: 'आई' }));
    expect((await say(CHILD, '12345'))[0].text).toBe(t('mr', 'badPhone'));
    expect((await say(CHILD, '+91 98000 00002'))[0].text).toBe(t('mr', 'ownPhone'));

    const added = await say(CHILD, '98000 00001');
    const child = await userOf(CHILD);
    const family = await Family.findById(child.familyId).orFail();
    expect(added[0].text).toContain(family.code);
    expect(added[1].ids).toContain('cmd:add');

    const invited = await userOf(ELDER);
    expect(invited).toMatchObject({
      step: 'invited',
      name: 'आई',
      role: 'elder',
      invitedBy: 'Ravi',
    });
    expect(invited.familyId?.equals(family._id)).toBe(true);

    const hello = await say(ELDER, 'नमस्कार');
    expect(hello[0].text).toContain('Ravi');
    expect(hello[1].ids).toEqual(['consent:yes', 'consent:no']);

    const welcome = await tap(ELDER, 'consent:yes');
    expect(welcome[0].text).toContain(family.code);
    expect(welcome[1].kind).toBe('list');
    expect(await userOf(ELDER)).toMatchObject({ step: 'done' });
  });

  it('a sibling who starts with JOIN lands in the same family', async () => {
    await setUp(ELDER, 'Kamla', 'elder');
    const { code } = await Family.findById((await userOf(ELDER)).familyId).orFail();

    expect((await say(SIBLING, `join ${code.toLowerCase()}`))[0].ids).toEqual([
      'lang:mr',
      'lang:hi',
      'lang:en',
    ]);
    await tap(SIBLING, 'lang:hi');
    await tap(SIBLING, 'consent:yes');
    const joined = await say(SIBLING, 'Sunil');

    expect(joined[0].text).toBe(t('hi', 'joined'));
    const sibling = await userOf(SIBLING);
    expect(sibling).toMatchObject({ step: 'done', role: 'family', language: 'hi' });
    expect(sibling.familyId?.equals((await userOf(ELDER)).familyId!)).toBe(true);
  });

  it('a wrong JOIN code falls back to normal setup', async () => {
    await say(SIBLING, 'JOIN ZZZZZZ');
    await tap(SIBLING, 'lang:en');
    await tap(SIBLING, 'consent:yes');
    const reply = await say(SIBLING, 'Sunil');
    expect(reply[0].text).toBe(t('en', 'badCode'));
    expect(reply[1].ids).toEqual(['role:elder', 'role:family']);
  });

  it('JOIN later moves someone out of a family only they are in', async () => {
    await setUp(ELDER, 'Kamla', 'elder');
    await setUp(SIBLING, 'Sunil', 'elder');
    const { code } = await Family.findById((await userOf(ELDER)).familyId).orFail();

    expect((await say(SIBLING, `JOIN ${code}`))[0].text).toBe(t('mr', 'joined'));
    expect(await Family.countDocuments()).toBe(1); // the empty family was removed
    // Kamla is in a family with someone else now, so she cannot be moved.
    await setUp(CHILD, 'Ravi', 'elder');
    const other = await Family.findById((await userOf(CHILD)).familyId).orFail();
    expect((await say(ELDER, `JOIN ${other.code}`))[0].text).toBe(t('mr', 'alreadyInFamily'));
  });
});

describe('games', () => {
  beforeEach(() => setUp(ELDER, 'Kamla', 'elder'));

  it('kodi: a wrong answer gets a hint, the right one gets 5 points', async () => {
    const question = await tap(ELDER, 'cmd:kodi');
    expect(question[0]).toMatchObject({ kind: 'buttons', ids: ['game:reveal'] });
    const item = findItem((await userOf(ELDER)).activeGame!.itemId)!;

    const hint = await say(ELDER, 'qqqq');
    expect(hint[0].text).toContain(t('mr', 'tryAgain', { hint: '' }).slice(0, 5));

    const right = await say(ELDER, item.answers[0]);
    expect(right[0].text).toBe(t('mr', 'correct', { points: 5, total: 5 }));
    expect(right[1].ids).toEqual(['game:more:kodi', 'cmd:menu']);

    const user = await userOf(ELDER);
    expect(user.points).toBe(5);
    expect(user.activeGame).toBeFalsy();
    expect(await GameResult.findOne({ waId: ELDER })).toMatchObject({ correct: true, attempts: 2 });
  });

  it('"show answer" reveals it, and "another" asks a new one', async () => {
    await tap(ELDER, 'cmd:kodi');
    const first = (await userOf(ELDER)).activeGame!.itemId;
    const reveal = await tap(ELDER, 'game:reveal');
    expect(reveal[0].text).toContain(findItem(first)!.display);

    await tap(ELDER, 'game:more:kodi');
    expect((await userOf(ELDER)).activeGame!.itemId).not.toBe(first);
  });

  it('a voice answer to a proverb is understood, and the reply is spoken', async () => {
    await tap(ELDER, 'cmd:mhani');
    const item = findItem((await userOf(ELDER)).activeGame!.itemId)!;

    const reply = await speak(ELDER, item.answers[0]);
    expect(jest.mocked(transcribe).mock.calls[0][0]).toMatchObject({ language: 'mr' });
    expect(reply.map((s) => s.kind)).toEqual(['text', 'audio', 'buttons']);
    expect(reply[0].text).toBe(t('mr', 'correct', { points: 10, total: 10 }));
  });

  it('a command during a game is a command, not an answer', async () => {
    await tap(ELDER, 'cmd:kodi');
    const reply = await say(ELDER, 'मेनू');
    expect(reply[0].kind).toBe('list');
  });

  it('a stale button does not count as an answer', async () => {
    await tap(ELDER, 'cmd:kodi');
    const reply = await tap(ELDER, 'consent:yes', 'हो');
    expect(reply[0].kind).toBe('list');
    expect((await userOf(ELDER)).activeGame?.attempts).toBe(0);
  });
});

describe('chat', () => {
  it("remembers the conversation and quietly notes an elder's mood", async () => {
    await setUp(ELDER, 'Kamla', 'elder');
    jest.mocked(companionReply).mockResolvedValue({
      reply: 'अरे, मी आहे ना गप्पा मारायला!',
      mood: 'low',
      concern: false,
      note: 'feels lonely',
    });

    expect((await say(ELDER, 'आज एकटं वाटतंय'))[0].text).toBe('अरे, मी आहे ना गप्पा मारायला!');
    await say(ELDER, 'मुलगा फोन करत नाही');

    const args = jest.mocked(companionReply).mock.calls[0][0];
    expect(args.person).toEqual({ name: 'Kamla', role: 'elder' });
    expect(args.history).toEqual([
      { role: 'user', text: 'आज एकटं वाटतंय' },
      { role: 'assistant', text: 'अरे, मी आहे ना गप्पा मारायला!' },
    ]);
    expect(await ChatTurn.countDocuments({ waId: ELDER })).toBe(4);

    const notes = await MoodNote.find({ waId: ELDER });
    expect(notes).toHaveLength(2);
    expect(notes[0]).toMatchObject({ mood: 'low', note: 'feels lonely' });
    expect(notes[0].familyId?.equals((await userOf(ELDER)).familyId!)).toBe(true);
  });

  it('does not keep mood notes for family members', async () => {
    await setUp(CHILD, 'Ravi', 'family');
    await say(CHILD, 'मेनू'); // leaves "add a parent" for now
    jest
      .mocked(companionReply)
      .mockResolvedValue({ reply: 'Hi', mood: 'good', concern: false, note: '' });
    await say(CHILD, 'कसं चाललंय?');
    expect(await MoodNote.countDocuments()).toBe(0);
  });
});

describe('other messages', () => {
  beforeEach(() => setUp(ELDER, 'Kamla', 'elder'));

  it('changes language from the menu', async () => {
    expect((await say(ELDER, 'भाषा'))[0].ids).toEqual(['lang:mr', 'lang:hi', 'lang:en']);
    const reply = await tap(ELDER, 'lang:en', 'English');
    expect(reply[0].text).toBe(t('en', 'languageChanged'));
    expect(reply[1].kind).toBe('list');
    expect((await userOf(ELDER)).language).toBe('en');
  });

  it('deletes everything after a confirmation', async () => {
    await say(ELDER, 'गप्पा');
    const ask = await say(ELDER, 'माहिती पुसा');
    expect(ask[0].ids).toEqual(['delete:yes', 'delete:no']);

    expect((await tap(ELDER, 'delete:yes'))[0].text).toBe(t('mr', 'deleted'));
    expect(await User.countDocuments({ waId: ELDER })).toBe(0);
    expect(await ChatTurn.countDocuments()).toBe(0);
    expect(await MoodNote.countDocuments()).toBe(0);
    expect(await Family.countDocuments()).toBe(0);
  });

  it('keeps everything when delete is cancelled', async () => {
    await say(ELDER, 'delete');
    expect((await tap(ELDER, 'delete:no'))[0].text).toBe(t('mr', 'deleteCancelled'));
    expect(await User.countDocuments({ waId: ELDER })).toBe(1);
  });

  it('answers a photo politely', async () => {
    const reply = await deliver({ id: 'wamid.photo', waId: ELDER, type: 'image', mediaId: 'M' });
    expect(reply).toEqual([expect.objectContaining({ text: t('mr', 'unsupported') })]);
  });

  it('says so when a voice note was silent', async () => {
    const reply = await speak(ELDER, '');
    expect(reply).toEqual([expect.objectContaining({ text: t('mr', 'didntHear') })]);
  });
});
