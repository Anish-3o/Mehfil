import { summarizeVisit } from '../src/ai/care';
import { isClaudeConfigured } from '../src/ai/claude';
import { confirmDelete } from '../src/bot/deleteData';
import { MAX_DAY_KM } from '../src/features/care/wari';
import { routineOfDay } from '../src/features/care/yoga';
import { dayActivity, pulseCard } from '../src/features/family/pulse';
import { pilotReport } from '../src/features/pilot/report';
import { WARI_KM } from '../src/culture/wari';
import { Exercise } from '../src/models/Exercise';
import { Family } from '../src/models/Family';
import { Medicine } from '../src/models/Medicine';
import { Recording } from '../src/models/Recording';
import { Visit } from '../src/models/Visit';
import { istDay } from '../src/utils/istDate';
import { synthesize } from '../src/ai/sarvam';
import {
  CHILD,
  ELDER,
  say,
  setUp,
  speak,
  tap,
  useConversationMocks,
  userOf,
  type Sent,
} from './helpers/conversation';
import { useTestDb } from './helpers/db';

// Stage 5 part B: Virtual Wari, yoga and doctor visits. Kamla (ELDER) and her son Ravi (CHILD).

jest.mock('../src/whatsapp/client');
jest.mock('../src/ai/sarvam');
jest.mock('../src/ai/companion');
jest.mock('../src/ai/claude');
jest.mock('../src/ai/care');

useTestDb();
useConversationMocks();

beforeEach(async () => {
  jest.mocked(isClaudeConfigured).mockReturnValue(true);
  await setUp(ELDER, 'Kamla', 'elder');
  const { code } = await Family.findById((await userOf(ELDER)).familyId).orFail();
  await say(CHILD, `JOIN ${code}`);
  await tap(CHILD, 'lang:mr');
  await tap(CHILD, 'consent:yes');
  await say(CHILD, 'Ravi');
});

const to = (sent: Sent[], waId: string) => sent.filter((s) => s.to === waId);

describe('Virtual Wari', () => {
  it('shows where the family is, with buttons to log a walk', async () => {
    const [status, ask] = await say(ELDER, 'वारी');
    expect(status.text).toContain('आळंदी');
    expect(status.text).toContain('पुणे');
    expect(ask.ids).toEqual(['walk:15', 'walk:30', 'walk:other']);
  });

  it("adds everyone's walks to one family total", async () => {
    const [logged] = await tap(ELDER, 'walk:30');
    expect(logged.text).toContain('2 किमी');
    await tap(CHILD, 'walk:other');
    const [mine] = await say(CHILD, '3000 पावलं');
    expect(mine.text).toContain('4');
    const [status] = await say(ELDER, 'वारी');
    expect(status.text).toContain('4 किमी');
    expect(status.text).toMatch(/Kamla 2 km, Ravi 2 km|Ravi 2 km, Kamla 2 km/);
  });

  it('a walk can be said as a voice note', async () => {
    await tap(ELDER, 'walk:other');
    const [logged] = await speak(ELDER, 'आज एक तास चालले');
    expect(logged.text).toContain('4 किमी');
    expect((await userOf(ELDER)).draft).toBeUndefined();
  });

  it('says so when the amount is not understood', async () => {
    await tap(ELDER, 'walk:other');
    const [reply] = await say(ELDER, 'खूप छान वाटलं');
    expect(reply.ids).toEqual(['walk:15', 'walk:30', 'walk:other']);
    expect(await Exercise.countDocuments()).toBe(0);
  });

  it('announces a stop reached to the walker and the family', async () => {
    const elder = await userOf(ELDER);
    await Exercise.create({
      waId: CHILD,
      familyId: elder.familyId,
      kind: 'walk',
      day: '2026-01-01',
      km: 21,
    });
    const sent = await tap(ELDER, 'walk:30');
    expect(to(sent, ELDER).some((s) => s.text.includes('पुणे'))).toBe(true);
    const family = to(sent, CHILD);
    expect(family).toHaveLength(1);
    expect(family[0].text).toContain('Kamla');
    expect(family[0].ids).toEqual(['cmd:wari']);
  });

  it('celebrates Pandharpur and starts the next Wari', async () => {
    const elder = await userOf(ELDER);
    await Exercise.create({
      waId: CHILD,
      familyId: elder.familyId,
      kind: 'walk',
      day: '2026-01-01',
      km: WARI_KM - 1,
    });
    const sent = await tap(ELDER, 'walk:30');
    expect(to(sent, ELDER).some((s) => s.text.includes('पंढरपूर') && s.text.includes('आळंदी'))).toBe(
      true,
    );
    const [status] = await say(ELDER, 'वारी');
    expect(status.text).toContain('🏅');
  });

  it('counts at most a day limit per person', async () => {
    await Exercise.create({ waId: ELDER, kind: 'walk', day: istDay().key, km: MAX_DAY_KM });
    const [reply] = await tap(ELDER, 'walk:30');
    expect(reply.text).toContain(String(MAX_DAY_KM));
    expect(await Exercise.countDocuments()).toBe(1);
  });
});

describe('yoga', () => {
  it("sends today's routine, read aloud, and notes it once a day", async () => {
    const sent = await say(ELDER, 'योग');
    const routine = routineOfDay();
    expect(sent[0].text).toContain(routine.steps[0].mr);
    expect(sent.some((s) => s.kind === 'audio')).toBe(true); // read aloud, though it was typed
    expect(synthesize).toHaveBeenCalled();
    const done = sent.find((s) => s.ids.length)!;
    expect(done.text).toContain('चक्कर');
    expect((await tap(ELDER, done.ids[0]))[0].text).toContain('शाब्बास');
    expect((await tap(ELDER, done.ids[0]))[0].text).toContain('आधीच');
    expect(await Exercise.countDocuments({ kind: 'yoga' })).toBe(1);
  });

  it('walks and yoga show in the Family Pulse and the report', async () => {
    await tap(ELDER, 'walk:30');
    await tap(ELDER, `yoga:done:${routineOfDay().id}`);
    const elder = await userOf(ELDER);
    const card = pulseCard(elder, await dayActivity(elder), 'mr');
    expect(card.text).toContain('2 किमी');
    expect(card.text).toContain('योग केला');
    expect((await pilotReport()).care).toMatchObject({
      walkers7d: 1,
      walkKm7d: 2,
      yogaSessions7d: 1,
    });
  });
});

describe('doctor visits', () => {
  const said = 'डॉक्टर म्हणाले रोज सकाळी Amlodipine 5 mg घ्या, मीठ कमी खा, पुढच्या महिन्यात परत या.';
  beforeEach(() => {
    jest.mocked(summarizeVisit).mockResolvedValue({
      medicines: [
        {
          name: 'Amlodipine',
          dose: '5 mg',
          slots: ['morning'],
          food: null,
          durationDays: null,
          notes: '',
        },
      ],
      foodAdvice: ['मीठ कमी खा'],
      tests: [],
      nextVisit: 'पुढच्या महिन्यात',
      unclear: [],
      summary: {
        mr: 'Kamla यांनी रोज सकाळी Amlodipine घ्यावी.',
        hi: 'Kamla को रोज़ सुबह Amlodipine लेनी है।',
        en: 'Kamla should take Amlodipine every morning.',
      },
    });
  });

  async function recordVisit() {
    await say(CHILD, 'डॉक्टर');
    await tap(CHILD, `visit:for:${ELDER}`);
    await tap(CHILD, `visit:rec:${ELDER}`);
    return speak(CHILD, said);
  }

  it('summarises what the doctor said and shares it with the elder', async () => {
    const sent = await recordVisit();
    const mine = to(sent, CHILD);
    expect(mine[0].text).toContain('Amlodipine');
    expect(mine[0].text).toContain('मीठ कमी खा');
    expect(mine[0].text).toContain('पुढच्या महिन्यात');
    expect(mine[0].ids[0]).toMatch(/^visit:play:/);
    expect(mine[1].ids[0]).toMatch(/^med:ok:/);
    const elder = to(sent, ELDER);
    expect(elder).toHaveLength(1);
    expect(elder[0].text).toContain('Ravi');
    expect(elder[0].text).toContain('रोज सकाळी Amlodipine');

    const visit = await Visit.findOne().orFail();
    expect(visit).toMatchObject({ waId: ELDER, recordedBy: CHILD });
    expect(visit.recordingId).toBeDefined();
    expect(jest.mocked(summarizeVisit).mock.calls[0]).toEqual([said, 'mr', 'Kamla']);

    // One tap turns the medicines into reminders for Kamla.
    await tap(CHILD, mine[1].ids[0]);
    expect(await Medicine.countDocuments({ waId: ELDER, active: true, source: 'visit' })).toBe(1);
  });

  it('can be listened to and looked up later', async () => {
    const sent = await recordVisit();
    const [audio] = await tap(ELDER, to(sent, ELDER)[0].ids[0]);
    expect(audio.text).toBeTruthy();
    const [menu] = await say(ELDER, 'डॉक्टर');
    expect(menu.ids).toEqual([`visit:rec:${ELDER}`, `visit:list:${ELDER}`]);
    const [list] = await tap(ELDER, `visit:list:${ELDER}`);
    const [card] = await tap(ELDER, list.ids[0]);
    expect(card.text).toContain('Amlodipine');
  });

  it('is kept from people outside the family', async () => {
    await recordVisit();
    const visit = await Visit.findOne().orFail();
    await setUp('919800000009', 'Other', 'elder');
    const [reply] = await tap('919800000009', `visit:show:${visit.id}`);
    expect(reply.kind).toBe('list'); // just the menu
  });

  it('asks again when the recording is too short', async () => {
    await say(CHILD, 'डॉक्टर');
    await tap(CHILD, `visit:for:${ELDER}`);
    await tap(CHILD, `visit:rec:${ELDER}`);
    const [reply] = await speak(CHILD, 'हं');
    expect(reply.text).toContain('छोटं');
    expect((await userOf(CHILD)).draft?.kind).toBe('visit');
  });

  it('is erased with the data of the person it is about', async () => {
    await recordVisit();
    const elder = await userOf(ELDER);
    elder.deleteRequestedAt = new Date();
    await confirmDelete(elder, 'mr');
    expect(await Visit.countDocuments()).toBe(0);
    expect(await Recording.countDocuments()).toBe(0);
  });
});
