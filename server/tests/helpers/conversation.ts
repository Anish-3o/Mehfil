import { companionReply } from '../../src/ai/companion';
import { isSarvamConfigured, synthesize, transcribe } from '../../src/ai/sarvam';
import { handleMessage } from '../../src/bot/handleMessage';
import { User } from '../../src/models/User';
import {
  downloadMedia,
  sendAudio,
  sendButtons,
  sendImage,
  sendList,
  sendTemplate,
  sendText,
} from '../../src/whatsapp/client';

// Drives whole conversations through handleMessage. The test file must mock
// '../src/whatsapp/client', '../src/ai/sarvam' and '../src/ai/companion' (jest.mock), and
// call useTestDb() and useConversationMocks().

export const ELDER = '919800000001';
export const CHILD = '919800000002';
export const SIBLING = '919800000003';

/** Default answers from the mocked services, set before each test. */
export function useConversationMocks(): void {
  beforeEach(() => {
    jest.mocked(isSarvamConfigured).mockReturnValue(true);
    jest
      .mocked(downloadMedia)
      .mockResolvedValue({ data: Buffer.from('ogg'), mimeType: 'audio/ogg' });
    jest.mocked(synthesize).mockResolvedValue(Buffer.from('mp3'));
    jest.mocked(companionReply).mockResolvedValue({
      reply: 'छान!',
      mood: null,
      concern: false,
      note: '',
    });
  });
}

export interface Sent {
  kind: 'text' | 'buttons' | 'list' | 'audio' | 'image' | 'template';
  to: string;
  /** For a template: its parameters, joined with " | ". */
  text: string;
  /** Button or list-row ids; for a template, its name. */
  ids: string[];
}

/** Everything sent since the last message, in the order it was sent. */
export function outbox(): Sent[] {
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
  add(jest.mocked(sendImage) as never, ([to]: [string]) => ({
    kind: 'image',
    to,
    text: '',
    ids: [],
  }));
  add(
    jest.mocked(sendTemplate) as never,
    ([to, name, , params]: [string, string, string, string[]]) => ({
      kind: 'template',
      to,
      text: params.join(' | '),
      ids: [name],
    }),
  );
  return all.sort((a, b) => a.order - b.order).map((x) => x.sent);
}

let messageNo = 0;

export async function deliver(msg: Parameters<typeof handleMessage>[0]): Promise<Sent[]> {
  jest.clearAllMocks(); // forget earlier calls; the mocked return values stay
  await handleMessage(msg);
  return outbox();
}

/** Runs a scheduled job and returns what it sent. */
export async function runJob<T>(job: () => Promise<T>): Promise<{ result: T; sent: Sent[] }> {
  jest.clearAllMocks();
  const result = await job();
  return { result, sent: outbox() };
}

export const say = (waId: string, text: string) =>
  deliver({ id: `wamid.${++messageNo}`, waId, type: 'text', text });

export const tap = (waId: string, buttonId: string, title = 'button') =>
  deliver({ id: `wamid.${++messageNo}`, waId, type: 'text', text: title, buttonId });

export const photo = (waId: string) =>
  deliver({ id: `wamid.${++messageNo}`, waId, type: 'image', mediaId: 'MEDIA_2' });

export const speak = (waId: string, transcript: string) => {
  jest.mocked(transcribe).mockResolvedValueOnce(transcript);
  return deliver({ id: `wamid.${++messageNo}`, waId, type: 'audio', mediaId: 'MEDIA_1' });
};

/** Sets up a person from their first message to the end of setup. */
export async function setUp(waId: string, name: string, role: 'elder' | 'family', lang = 'mr') {
  await say(waId, 'नमस्कार');
  await tap(waId, `lang:${lang}`);
  await tap(waId, 'consent:yes');
  await say(waId, name);
  return tap(waId, `role:${role}`);
}

export const userOf = (waId: string) => User.findOne({ waId }).orFail();
