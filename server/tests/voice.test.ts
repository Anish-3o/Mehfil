import { env } from '../src/config/env';
import { formatDayKey } from '../src/features/family/birthday';
import { pilotReport } from '../src/features/pilot/report';
import { runVoicePrompt } from '../src/features/voice';
import { runCapsules } from '../src/features/voice/capsule';
import { t } from '../src/i18n/messages';
import { Capsule } from '../src/models/Capsule';
import { Family } from '../src/models/Family';
import { Keepsake } from '../src/models/Keepsake';
import { Recording } from '../src/models/Recording';
import { User } from '../src/models/User';
import { istDay } from '../src/utils/istDate';
import {
  CHILD,
  ELDER,
  photo,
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

// Stage 4: voice and heritage. Kamla (ELDER) and her son Ravi (CHILD).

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
const ovi = 'दळण दळिता गाते ओवी माझ्या माहेराची';

async function shareOvi() {
  await say(ELDER, 'ओवी');
  return speak(ELDER, ovi);
}

describe('voice corner', () => {
  it('is in the main menu, with every voice feature', async () => {
    const [menu] = await say(ELDER, 'मेनू');
    expect(menu.ids).toContain('cmd:voice');
    expect((await tap(ELDER, 'cmd:voice'))[0].ids).toEqual([
      'cmd:ovi',
      'cmd:abhang',
      'cmd:katha',
      'cmd:kavita',
      'cmd:recipe',
      'cmd:ask',
      'cmd:capsule',
      'cmd:treasure',
      'cmd:radio',
      'cmd:farmaish',
    ]);
  });
});

describe('heritage recordings', () => {
  it('an Ovi is kept with its recording and goes to the family with ❤️', async () => {
    const [ask] = await say(ELDER, 'ओवी');
    expect(ask).toMatchObject({ text: t('mr', 'heritageAskOvi'), ids: ['draft:cancel'] });

    const sent = await speak(ELDER, ovi);
    const keepsake = await Keepsake.findOne({ kind: 'ovi' }).orFail();
    expect(keepsake).toMatchObject({
      waId: ELDER,
      text: ovi,
      title: 'दळण दळिता गाते ओवी माझ्या माहेराची',
    });
    expect(await Recording.countDocuments({ waId: ELDER })).toBe(1);
    expect(to(sent, CHILD).map((s) => s.kind)).toEqual(['buttons', 'audio']);
    expect(to(sent, CHILD)[0].ids).toEqual([`heart:${keepsake.id}`]);
    expect(to(sent, CHILD)[0].text).toContain(ovi);
    expect(to(sent, ELDER)[0].text).toBe(t('mr', 'heritageShared', { kind: t('mr', 'kindOvi') }));
  });

  it('keeps a song even when speech-to-text heard no words', async () => {
    await say(ELDER, 'ओवी');
    const sent = await speak(ELDER, '');
    expect(to(sent, ELDER)[0].text).not.toBe(t('mr', 'didntHear'));
    const keepsake = await Keepsake.findOne({ kind: 'ovi' }).orFail();
    expect(keepsake.title).toBe(`${t('mr', 'kindOvi')} · ${formatDayKey(istDay().key, 'mr')}`);
    expect(keepsake.recordingId).toBeTruthy();
  });

  it('❤️ tells the elder once; the treasure plays it again', async () => {
    await shareOvi();
    const { id } = await Keepsake.findOne().orFail();
    const hearted = await tap(CHILD, `heart:${id}`);
    expect(to(hearted, CHILD)[0].text).toBe(t('mr', 'heartSent', { name: 'Kamla' }));
    expect(to(hearted, ELDER)[0].text).toContain('Ravi');
    expect(to(await tap(CHILD, `heart:${id}`), ELDER)).toEqual([]);

    const [list] = await say(CHILD, 'खजिना');
    expect(list.ids).toEqual([`arch:${id}`]);
    const replay = await tap(CHILD, `arch:${id}`);
    expect(replay.map((s) => s.kind)).toEqual(['buttons', 'audio']);
  });

  it('any command cancels a recording that was about to be made', async () => {
    await say(ELDER, 'ओवी');
    expect((await say(ELDER, 'कोडे'))[0].ids).toEqual(['game:reveal']);
    expect((await userOf(ELDER)).draft).toBeFalsy();
  });
});

describe("Aaji's kitchen", () => {
  it('a recipe goes to the family; a grandchild cooks it and Aaji rates the photo', async () => {
    expect((await say(ELDER, 'रेसिपी'))[0].text).toBe(t('mr', 'recipeAskDish'));
    expect((await say(ELDER, 'पुरणपोळी'))[0].text).toBe(
      t('mr', 'recipeAskHow', { dish: 'पुरणपोळी' }),
    );
    const shared = await speak(ELDER, 'चणाडाळ शिजवून गूळ घालून पुरण करायचं');
    const recipe = await Keepsake.findOne({ kind: 'recipe' }).orFail();
    expect(recipe.title).toBe('पुरणपोळी');
    expect(to(shared, CHILD)[0].ids).toEqual([`cook:${recipe.id}`, `heart:${recipe.id}`]);

    expect((await tap(CHILD, `cook:${recipe.id}`))[0].text).toBe(
      t('mr', 'cookAskPhoto', { dish: 'पुरणपोळी', name: 'Kamla' }),
    );
    const cooked = await photo(CHILD);
    expect(to(cooked, ELDER).map((s) => s.kind)).toEqual(['image', 'buttons']);
    const rate = `rate:${recipe.id}:${CHILD}:3`;
    expect(to(cooked, ELDER)[1].ids).toEqual([
      rate,
      `rate:${recipe.id}:${CHILD}:2`,
      `rate:${recipe.id}:${CHILD}:1`,
    ]);
    expect(to(cooked, CHILD)[0].text).toBe(t('mr', 'cookSent', { name: 'Kamla' }));

    const rated = await tap(ELDER, rate);
    expect(to(rated, CHILD)[0].text).toBe(
      t('mr', 'cookRated', { name: 'Kamla', dish: 'पुरणपोळी', stars: '⭐⭐⭐' }),
    );
    expect((await Keepsake.findById(recipe.id).orFail()).cooks).toMatchObject([
      { waId: CHILD, stars: 3 },
    ]);
  });

  it('a photo at any other time is still not understood', async () => {
    expect((await photo(ELDER))[0].text).toBe(t('mr', 'unsupported'));
  });
});

describe('Ask Aaji', () => {
  it('a question reaches the elder, who answers by voice; the answer goes back', async () => {
    expect((await say(CHILD, 'सल्ला'))[0].text).toContain('Kamla');
    const asked = await say(CHILD, 'परीक्षेची भीती कशी घालवायची?');
    const question = await Keepsake.findOne({ kind: 'advice' }).orFail();
    expect(to(asked, ELDER)[0]).toMatchObject({ ids: [`answer:${question.id}`] });
    expect(to(asked, CHILD)[0].text).toBe(t('mr', 'askSent', { name: 'Kamla' }));

    // Elders see the questions waiting for them.
    expect((await say(ELDER, 'सल्ला'))[0].ids).toEqual([`answer:${question.id}`]);
    await tap(ELDER, `answer:${question.id}`);
    const answered = await speak(ELDER, 'रोज थोडं थोडं वाचायचं, बाळा');
    expect(to(answered, CHILD).map((s) => s.kind)).toEqual(['buttons', 'audio']);
    expect(to(answered, CHILD)[0].ids).toEqual([`relay:${ELDER}`, `heart:${question.id}`]);
    expect(to(answered, CHILD)[0].text).toContain('रोज थोडं थोडं वाचायचं, बाळा');
    expect(to(answered, ELDER)[0].text).toBe(t('mr', 'answerThanksElder', { name: 'Ravi' }));
    expect((await tap(ELDER, `answer:${question.id}`))[0].text).toBe(t('mr', 'answerAlready'));
  });
});

describe('time capsule', () => {
  async function sealFor2031() {
    const [who] = await say(ELDER, 'कॅप्सूल');
    expect(who.ids).toEqual([`cap:to:${CHILD}`]);
    const [when] = await tap(ELDER, `cap:to:${CHILD}`);
    expect(when.ids).toEqual(['cap:when:1y', 'cap:when:5y', 'cap:when:10y', 'cap:when:date']);
    await tap(ELDER, 'cap:when:date');
    expect((await say(ELDER, '15/8'))[0].text).toBe(t('mr', 'capsuleBadDate'));
    await say(ELDER, '15/8/2031');
    return speak(ELDER, 'बाळा, तुझ्या लग्नाच्या दिवशी हे ऐक');
  }

  it('is sealed until its day, and the recipient knows one is waiting', async () => {
    const sent = await sealFor2031();
    const date = formatDayKey('2031-08-15', 'mr');
    expect(to(sent, ELDER)[0].text).toBe(t('mr', 'capsuleSealed', { name: 'Ravi', date }));
    expect(to(sent, CHILD)[0].text).toBe(t('mr', 'capsuleWaiting', { name: 'Kamla', date }));
    expect(await Capsule.findOne()).toMatchObject({ to: CHILD, deliverOn: '2031-08-15' });
    expect((await runJob(() => runCapsules())).result).toMatchObject({ due: 0 });
  });

  it('opens on the day, with the recording, and the sender is told', async () => {
    await sealFor2031();
    await Capsule.updateOne({}, { deliverOn: istDay().key });
    const { result, sent } = await runJob(() => runCapsules());
    expect(result).toMatchObject({ due: 1, opened: 1 });
    expect(to(sent, CHILD).map((s) => s.kind)).toEqual(['buttons', 'audio']);
    expect(to(sent, CHILD)[0].text).toContain('बाळा, तुझ्या लग्नाच्या दिवशी हे ऐक');
    expect(to(sent, ELDER)[0].text).toBe(t('mr', 'capsuleDelivered', { name: 'Ravi' }));
    expect((await runJob(() => runCapsules())).result).toMatchObject({ due: 0 });
  });

  it('outside the window: a template says it opened, and it comes with their next message', async () => {
    await sealFor2031();
    await Capsule.updateOne({}, { deliverOn: istDay().key });
    await User.updateOne({ waId: CHILD }, { lastInboundAt: new Date(Date.now() - 2 * DAY_MS) });
    env.USE_TEMPLATES = true;
    try {
      const { sent } = await runJob(() => runCapsules());
      expect(sent).toEqual([expect.objectContaining({ kind: 'template', to: CHILD })]);
      expect((await runJob(() => runCapsules())).sent).toEqual([]); // told once
    } finally {
      env.USE_TEMPLATES = false;
    }
    const next = await say(CHILD, 'नमस्कार');
    expect(to(next, CHILD)[0].text).toContain('Kamla');
    expect(to(next, CHILD)[0].text).toContain('बाळा, तुझ्या लग्नाच्या दिवशी हे ऐक');
    expect(
      to(next, CHILD)
        .map((s) => s.kind)
        .slice(0, 2),
    ).toEqual(['buttons', 'audio']);
    expect((await Capsule.findOne().orFail()).deliveredAt).toBeTruthy();
  });

  it("can open on the person's next birthday", async () => {
    await User.updateOne({ waId: CHILD }, { birthday: { day: 1, month: 1 } });
    await say(ELDER, 'कॅप्सूल');
    const [when] = await tap(ELDER, `cap:to:${CHILD}`);
    expect(when.ids[0]).toBe('cap:when:birthday');
    await tap(ELDER, 'cap:when:birthday');
    await say(ELDER, 'वाढदिवसाच्या शुभेच्छा');
    expect((await Capsule.findOne().orFail()).deliverOn).toBe(`${istDay().year + 1}-01-01`);
  });
});

describe('the Wednesday nudge and the report', () => {
  it('invites elders to share their voice on Wednesdays only, once', async () => {
    const wednesday = Date.UTC(2026, 11, 16, 3);
    expect((await runJob(() => runVoicePrompt(wednesday - DAY_MS))).result).toEqual({ elders: 0 });
    const { result, sent } = await runJob(() => runVoicePrompt(wednesday));
    expect(result).toMatchObject({ elders: 1, sent: 1 });
    expect(sent[0].to).toBe(ELDER);
    expect(sent[0].ids[1]).toBe('cmd:treasure');
    expect((await runJob(() => runVoicePrompt(wednesday))).sent).toEqual([]);
  });

  it('the pilot report counts elders who shared their voice', async () => {
    await shareOvi();
    const { voice } = await pilotReport();
    expect(voice).toMatchObject({ elders7d: 1, sharingElders7d: 1, keepsakes7d: { ovi: 1 } });
  });

  it('"delete my data" erases keepsakes, recordings and capsules', async () => {
    await shareOvi();
    await say(ELDER, 'कॅप्सूल');
    await tap(ELDER, `cap:to:${CHILD}`);
    await tap(ELDER, 'cap:when:1y');
    await speak(ELDER, 'एक वर्षाने ऐक');
    await say(ELDER, 'माहिती पुसा');
    await tap(ELDER, 'delete:yes');
    expect(await Keepsake.countDocuments()).toBe(0);
    expect(await Recording.countDocuments()).toBe(0);
    expect(await Capsule.countDocuments()).toBe(0);
  });
});
