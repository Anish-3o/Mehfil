import { spawnSync } from 'node:child_process';
import { isSarvamConfigured } from '../src/ai/sarvam';
import { radioWeek, runRadio } from '../src/features/radio/show';
import { t } from '../src/i18n/messages';
import { Family } from '../src/models/Family';
import { Keepsake } from '../src/models/Keepsake';
import { RadioShow } from '../src/models/RadioShow';
import { ffmpegJoiner, joinArgs, type AudioPart } from '../src/utils/ffmpeg';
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

// Stage 4: Mehfil Radio. Kamla (ELDER) and her son Ravi (CHILD). ffmpeg is replaced by a fake
// joiner, except in the last test, which runs the real ffmpeg when it is installed.

jest.mock('../src/whatsapp/client');
jest.mock('../src/ai/sarvam');
jest.mock('../src/ai/companion');

useTestDb();
useConversationMocks();

beforeEach(async () => {
  await setUp(ELDER, 'Kamla', 'elder');
  const { code } = await Family.findById((await userOf(ELDER)).familyId).orFail();
  await say(CHILD, `JOIN ${code}`);
  await tap(CHILD, 'lang:mr');
  await tap(CHILD, 'consent:yes');
  await say(CHILD, 'Ravi');
});

const to = (sent: Sent[], waId: string) => sent.filter((s) => s.to === waId);

/** A fake ffmpeg: remembers what it was given. */
function fakeJoiner() {
  const calls: AudioPart[][] = [];
  const join = jest.fn(async (parts: AudioPart[]) => {
    calls.push(parts);
    return Buffer.from('OggS-show');
  });
  return { join, calls };
}

/** An Ovi, a hearted story and a spoken dedication from Ravi. */
async function aWeekOfVoices() {
  await say(ELDER, 'ओवी');
  await speak(ELDER, 'दळण दळिता गाते ओवी');
  await say(ELDER, 'गोष्ट');
  await speak(ELDER, 'आमच्या गावात एक जुनं वडाचं झाड होतं');
  const story = await Keepsake.findOne({ kind: 'story' }).orFail();
  await tap(CHILD, `heart:${story.id}`);
  expect((await say(CHILD, 'फर्माईश'))[0].text).toBe(t('mr', 'dedicationAsk'));
  expect((await speak(CHILD, 'आईसाठी खास'))[0].text).toBe(t('mr', 'dedicationSaved'));
}

describe('Mehfil Radio', () => {
  it("plans, joins and sends the family's weekly show, once", async () => {
    await aWeekOfVoices();
    const { join, calls } = fakeJoiner();
    const { result, sent } = await runJob(() => runRadio(join));
    expect(result).toMatchObject({
      planned: 1,
      rendered: 1,
      failedShows: 0,
      delivered: 1,
      sent: 2,
    });

    const show = await RadioShow.findOne().orFail();
    expect(show.week).toBe(radioWeek());
    // Welcome, the dedication, the hearted story before the Ovi, goodbye.
    expect(show.segments.map((s) => s.label ?? null)).toEqual([
      null,
      `💌 ${t('mr', 'radioDedicationLabel', { name: 'Ravi' })}`,
      '📖 Kamla: आमच्या गावात एक जुनं वडाचं झाड',
      '🌾 Kamla: दळण दळिता गाते ओवी',
      null,
    ]);
    // Spoken lines (mp3 from Sarvam) around the three recordings, each cut at 3 minutes.
    expect(calls[0].map((p) => p.mimeType)).toEqual([
      'audio/mpeg',
      'audio/mpeg',
      'audio/ogg',
      'audio/mpeg',
      'audio/ogg',
      'audio/mpeg',
      'audio/ogg',
      'audio/mpeg',
    ]);
    expect(calls[0].filter((p) => p.maxSeconds === 180)).toHaveLength(3);

    for (const waId of [ELDER, CHILD]) {
      expect(to(sent, waId).map((s) => s.kind)).toEqual(['text', 'audio']);
      expect(to(sent, waId)[0].text).toContain('🌾 Kamla: दळण दळिता गाते ओवी');
    }
    expect((await runJob(() => runRadio(join))).result).toMatchObject({ planned: 0, delivered: 0 });
  });

  it('"रेडिओ" plays the latest show, or explains the radio before the first one', async () => {
    expect((await say(ELDER, 'रेडिओ'))[0].text).toBe(t('mr', 'radioNone'));
    await aWeekOfVoices();
    await runRadio(fakeJoiner().join);
    expect((await say(ELDER, 'रेडिओ')).map((s) => s.kind)).toEqual(['text', 'audio']);
  });

  it('without Sarvam the show is the recordings alone; with nothing to play there is no show', async () => {
    await aWeekOfVoices();
    jest.mocked(isSarvamConfigured).mockReturnValue(false);
    const { join, calls } = fakeJoiner();
    await runRadio(join);
    expect(calls[0].map((p) => p.mimeType)).toEqual(['audio/ogg', 'audio/ogg', 'audio/ogg']);
  });

  it('a show that fails is reported, not sent', async () => {
    await aWeekOfVoices();
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const broken = jest.fn().mockRejectedValue(new Error('ffmpeg failed (exit 1)'));
    const { result, sent } = await runJob(() => runRadio(broken));
    expect(result).toMatchObject({ failedShows: 1, delivered: 0 });
    expect(sent).toEqual([]);
    expect(await RadioShow.findOne()).toMatchObject({
      status: 'failed',
      error: 'ffmpeg failed (exit 1)',
    });
  });

  it('a family with nothing new this week gets no show', async () => {
    expect((await runRadio(fakeJoiner().join)).planned).toBe(0);
  });

  it('"delete my data" removes shows with that voice in them', async () => {
    await aWeekOfVoices();
    await runRadio(fakeJoiner().join);
    await say(ELDER, 'माहिती पुसा');
    await tap(ELDER, 'delete:yes');
    expect(await RadioShow.countDocuments()).toBe(0);
  });

  it('a week runs from Sunday', () => {
    expect(radioWeek(Date.UTC(2026, 11, 16, 3))).toBe('2026-12-13'); // Wednesday → Sunday
    expect(radioWeek(Date.UTC(2026, 11, 13, 3))).toBe('2026-12-13'); // Sunday itself
  });
});

describe('ffmpeg', () => {
  it('cuts long inputs, evens out the format, adds pauses and joins in order', () => {
    const args = joinArgs([{ path: 'a.mp3' }, { path: 'b.ogg', maxSeconds: 180 }], 'out.ogg');
    expect(args.join(' ')).toContain('-i a.mp3 -t 180 -i b.ogg');
    const filter = args[args.indexOf('-filter_complex') + 1];
    expect(filter).toContain('[0:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=mono');
    expect(filter).toContain('[a0][a1]concat=n=2:v=0:a=1[out]');
    expect(args.slice(-1)).toEqual(['out.ogg']);
  });

  // Runs only where ffmpeg is installed (set FFMPEG_PATH, or have ffmpeg on the PATH).
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
  const hasFfmpeg = spawnSync(ffmpeg, ['-version']).status === 0;
  (hasFfmpeg ? it : it.skip)('really joins clips into one Ogg/Opus file', async () => {
    const tone = (seconds: number, mp3: boolean) => {
      const out = spawnSync(ffmpeg, [
        '-loglevel',
        'error',
        '-f',
        'lavfi',
        '-i',
        `sine=frequency=440:duration=${seconds}`,
        '-f',
        mp3 ? 'mp3' : 'ogg',
        '-',
      ]);
      return out.stdout;
    };
    const joined = await ffmpegJoiner(ffmpeg)([
      { data: tone(1, true), mimeType: 'audio/mpeg' },
      { data: tone(2, false), mimeType: 'audio/ogg', maxSeconds: 1 },
    ]);
    expect(joined.subarray(0, 4).toString()).toBe('OggS');
  });
});
