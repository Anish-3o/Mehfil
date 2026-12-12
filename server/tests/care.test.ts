import { checkScam, readPrescription } from '../src/ai/care';
import { isClaudeConfigured } from '../src/ai/claude';
import { confirmDelete } from '../src/bot/deleteData';
import { runReminders } from '../src/features/care/reminders';
import { dayActivity, pulseCard } from '../src/features/family/pulse';
import { pilotReport, reportText } from '../src/features/pilot/report';
import { DoseLog } from '../src/models/DoseLog';
import { Family } from '../src/models/Family';
import { Medicine } from '../src/models/Medicine';
import { istDay } from '../src/utils/istDate';
import {
  CHILD,
  deliver,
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

// Stage 5 part A: medicine reminders and the scam check. Kamla (ELDER) and her son Ravi
// (CHILD).

jest.mock('../src/whatsapp/client');
jest.mock('../src/ai/sarvam');
jest.mock('../src/ai/companion');
jest.mock('../src/ai/claude');
jest.mock('../src/ai/care');

useTestDb();
useConversationMocks();

const MINUTE = 60 * 1000;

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
/** Today, at this IST time. */
function todayAt(hour: number, minute: number): number {
  const { year, month, day } = istDay();
  return Date.UTC(year, month - 1, day, hour, minute) - (5 * 60 + 30) * MINUTE;
}

async function elderAddsMedicine(name = 'BP ची गोळी 5 mg', code = 'mn') {
  await say(ELDER, 'औषध');
  await tap(ELDER, `med:add:${ELDER}`);
  await say(ELDER, name);
  return tap(ELDER, `med:slots:${code}`);
}

describe('adding medicines', () => {
  it('is in the Health menu, under More', async () => {
    const [more] = await tap(ELDER, 'cmd:more');
    expect(more.ids).toContain('cmd:care');
    const [care] = await tap(ELDER, 'cmd:care');
    expect(care.ids).toEqual(['cmd:medicine', 'cmd:doctor', 'cmd:wari', 'cmd:yoga', 'cmd:scam']);
  });

  it('lets an elder add one by name and times', async () => {
    const [menu] = await say(ELDER, 'औषध');
    expect(menu.kind).toBe('list');
    expect(menu.ids).toEqual([`med:add:${ELDER}`, `med:photo:${ELDER}`, `med:times:${ELDER}`]);

    await tap(ELDER, `med:add:${ELDER}`);
    const [slots] = await speak(ELDER, 'BP ची गोळी 5 mg');
    expect(slots.kind).toBe('list');
    expect(slots.ids).toContain('med:slots:mn');

    const [saved] = await tap(ELDER, 'med:slots:mn');
    expect(saved.text).toContain('8:00 AM, 9:00 PM');
    const med = await Medicine.findOne({ waId: ELDER }).orFail();
    expect(med).toMatchObject({ name: 'BP ची गोळी 5 mg', active: true, source: 'typed' });
    expect([...med.slots]).toEqual(['morning', 'night']);
    expect((await userOf(ELDER)).draft).toBeUndefined();

    const [list] = await say(ELDER, 'गोळ्या');
    expect(list.text).toContain('BP ची गोळी 5 mg');
    expect(list.ids).toContain(`med:remove:${ELDER}`);
  });

  it("lets a family member add an elder's medicine, and tells the elder", async () => {
    const [whose] = await say(CHILD, 'औषध');
    expect(whose.ids).toEqual([`med:for:${ELDER}`, `med:for:${CHILD}`]);
    await tap(CHILD, `med:for:${ELDER}`);
    await tap(CHILD, `med:add:${ELDER}`);
    await say(CHILD, 'Calcium');
    const sent = await tap(CHILD, 'med:slots:a');
    expect(to(sent, CHILD)[0].text).toContain('Kamla');
    expect(to(sent, ELDER)[0].text).toContain('Ravi');
    expect(to(sent, ELDER)[0].text).toContain('1:00 PM');
    expect(await Medicine.countDocuments({ waId: ELDER, addedBy: CHILD })).toBe(1);
  });

  it("does not let anyone change a stranger's medicines", async () => {
    await setUp('919800000009', 'Other', 'elder');
    await say(CHILD, 'औषध');
    const [reply] = await tap(CHILD, 'med:add:919800000009');
    expect(reply.kind).toBe('list'); // just the menu again
    expect((await userOf(CHILD)).draft).toBeUndefined();
  });

  it('changes a reminder time', async () => {
    await say(ELDER, 'औषध');
    const [slots] = await tap(ELDER, `med:times:${ELDER}`);
    expect(slots.ids).toHaveLength(4);
    const [choices] = await tap(ELDER, `med:time:${ELDER}:morning`);
    expect(choices.ids).toContain(`med:set:${ELDER}:morning:0730`);
    const [done] = await tap(ELDER, `med:set:${ELDER}:morning:0730`);
    expect(done.text).toContain('7:30 AM');
    expect((await userOf(ELDER)).medTimes?.morning).toBe('07:30');
    // A time not on the list is refused.
    await tap(ELDER, `med:set:${ELDER}:morning:0310`);
    expect((await userOf(ELDER)).medTimes?.morning).toBe('07:30');
  });

  it('removes a medicine', async () => {
    await elderAddsMedicine();
    const [pick] = await tap(ELDER, `med:remove:${ELDER}`);
    const [done] = await tap(ELDER, pick.ids[0]);
    expect(done.text).toContain('BP ची गोळी');
    expect(await Medicine.countDocuments()).toBe(0);
  });

  it('a command cancels a medicine being added', async () => {
    await say(ELDER, 'औषध');
    await tap(ELDER, `med:add:${ELDER}`);
    await say(ELDER, 'कोडे');
    expect((await userOf(ELDER)).draft).toBeUndefined();
  });
});

describe('prescription photos', () => {
  beforeEach(() => {
    jest.mocked(readPrescription).mockResolvedValue({
      isPrescription: true,
      medicines: [
        {
          name: 'Amlodipine',
          dose: '5 mg',
          slots: ['morning'],
          food: 'after',
          durationDays: 30,
          notes: '',
        },
        { name: 'Paracetamol', dose: '', slots: [], food: null, durationDays: null, notes: '' },
      ],
      otherInstructions: ['रोज 30 मिनिटे चाला'],
      unclear: [],
    });
  });

  it('reads the medicines and starts reminders only after "Correct"', async () => {
    await say(CHILD, 'औषध');
    await tap(CHILD, `med:photo:${ELDER}`);
    const sent = await photo(CHILD);
    expect(sent[0].text).toContain('Amlodipine 5 mg');
    expect(sent[0].text).toContain('रोज 30 मिनिटे चाला');
    expect(sent[1].ids[0]).toMatch(/^med:ok:/);
    expect(await Medicine.countDocuments({ active: true })).toBe(0);

    const confirm = await tap(CHILD, sent[1].ids[0]);
    expect(to(confirm, CHILD)[0].text).toContain('8:00 AM');
    expect(to(confirm, ELDER)[0].text).toContain('Amlodipine');
    const meds = await Medicine.find();
    expect(meds).toHaveLength(1); // "only when needed" is not kept
    expect(meds[0]).toMatchObject({ active: true, startOn: istDay().key });
    expect(meds[0].endOn).toBeDefined();
    // A second tap does nothing.
    expect((await tap(CHILD, sent[1].ids[0]))[0].kind).toBe('list');
  });

  it('throws the medicines away on "Wrong"', async () => {
    await say(ELDER, 'औषध');
    await tap(ELDER, `med:photo:${ELDER}`);
    const sent = await photo(ELDER);
    await tap(ELDER, sent[1].ids[1]);
    expect(await Medicine.countDocuments()).toBe(0);
  });

  it('says so when the photo is not a prescription', async () => {
    jest.mocked(readPrescription).mockResolvedValue({
      isPrescription: false,
      medicines: [],
      otherInstructions: [],
      unclear: [],
    });
    await say(ELDER, 'औषध');
    await tap(ELDER, `med:photo:${ELDER}`);
    const [reply] = await photo(ELDER);
    expect(reply.text).toContain('प्रिस्क्रिप्शनचा वाटत नाही');
  });

  it('is not offered when the AI is off', async () => {
    jest.mocked(isClaudeConfigured).mockReturnValue(false);
    await say(ELDER, 'औषध');
    await tap(ELDER, `med:photo:${ELDER}`);
    expect((await userOf(ELDER)).draft).toBeUndefined();
  });
});

describe('reminders', () => {
  it('reminds at the time, once, and "Taken" is noted', async () => {
    await elderAddsMedicine();
    const now = todayAt(8, 5);
    const { result, sent } = await runJob(() => runReminders(now));
    expect(result).toMatchObject({ reminded: 1, sent: 1 });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: ELDER, kind: 'buttons' });
    expect(sent[0].text).toContain('BP ची गोळी 5 mg');

    // The job running again in the same window sends nothing.
    expect((await runJob(() => runReminders(now + 10 * MINUTE))).sent).toHaveLength(0);
    // Before the time, nothing.
    expect((await runJob(() => runReminders(todayAt(7, 50)))).sent).toHaveLength(0);

    const [ack] = await tap(ELDER, sent[0].ids[0]);
    expect(ack.text).toContain('नोंद');
    expect(await DoseLog.countDocuments({ takenAt: { $ne: null } })).toBe(1);
    // Taken: no note to the family later.
    expect((await runJob(() => runReminders(now + 70 * MINUTE))).sent).toHaveLength(0);
  });

  it('tells the family when an elder has not taken them after an hour', async () => {
    await elderAddsMedicine();
    const now = todayAt(21, 0);
    await runJob(() => runReminders(now));
    const { result, sent } = await runJob(() => runReminders(now + 61 * MINUTE));
    expect(result.missed).toMatchObject({ elders: 1, sent: 1 });
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe(CHILD);
    expect(sent[0].text).toContain('Kamla');
    expect(sent[0].ids).toEqual([`relay:${ELDER}`]);
    // Only once.
    expect((await runJob(() => runReminders(now + 80 * MINUTE))).sent).toHaveLength(0);

    // "घेतली" typed later: the family hears that too.
    const late = await say(ELDER, 'घेतली');
    expect(to(late, ELDER)[0].text).toContain('नोंद');
    expect(to(late, CHILD)[0].text).toContain('Kamla');
  });

  it('follows the times the person chose', async () => {
    await elderAddsMedicine('Thyroid', 'm');
    await tap(ELDER, `med:set:${ELDER}:morning:0630`);
    expect((await runJob(() => runReminders(todayAt(8, 0)))).sent).toHaveLength(0);
    expect((await runJob(() => runReminders(todayAt(6, 40)))).sent).toHaveLength(1);
  });

  it('stops after the last day', async () => {
    await elderAddsMedicine();
    await Medicine.updateMany({}, { endOn: '2020-01-01' });
    expect((await runJob(() => runReminders(todayAt(8, 0)))).sent).toHaveLength(0);
  });

  it('"Taken" with nothing to mark says so', async () => {
    const [reply] = await say(ELDER, 'घेतली');
    expect(reply.text).toContain('कोणतीही आठवण नाही');
  });

  it('shows in the Family Pulse and the pilot report', async () => {
    await elderAddsMedicine();
    const now = todayAt(8, 5);
    await runJob(() => runReminders(now));
    await say(ELDER, 'घेतली');
    const elder = await userOf(ELDER);
    const card = pulseCard(elder, await dayActivity(elder, now + MINUTE), 'mr', now + MINUTE);
    expect(card.text).toContain('1 पैकी 1');
    const report = await pilotReport();
    expect(report.care).toMatchObject({
      peopleWithMedicines: 1,
      reminders7d: 1,
      taken7d: 1,
      missedAlerts7d: 0,
    });
    expect(reportText(report)).toContain('People with medicine reminders: 1');
  });

  it('are erased with the data', async () => {
    await elderAddsMedicine();
    await runJob(() => runReminders(todayAt(8, 5)));
    const elder = await userOf(ELDER);
    elder.deleteRequestedAt = new Date();
    await confirmDelete(elder, 'mr');
    expect(await Medicine.countDocuments()).toBe(0);
    expect(await DoseLog.countDocuments()).toBe(0);
  });
});

describe('scam check', () => {
  const fake = 'प्रिय ग्राहक, तुमचं KYC अपडेट करा नाहीतर खाते बंद होईल http://sbi-kyc.xyz';

  it('checks a message sent after asking', async () => {
    jest.mocked(checkScam).mockResolvedValue({
      verdict: 'scam',
      reasons: ['बँक असे मेसेज पाठवत नाही'],
      advice: 'मेसेज डिलीट करा.',
    });
    const [ask] = await say(ELDER, 'खरं की फसवं?');
    expect(ask.ids).toEqual(['draft:cancel']);
    const [answer] = await say(ELDER, fake);
    expect(answer.text).toContain('🚨');
    expect(answer.text).toContain('बँक असे मेसेज पाठवत नाही');
    expect(answer.text).toContain('1930');
    expect(jest.mocked(checkScam).mock.calls[0][0]).toEqual({ text: fake, photo: undefined });
  });

  it('takes a screenshot', async () => {
    jest.mocked(checkScam).mockResolvedValue({ verdict: 'safe', reasons: [], advice: '' });
    await tap(ELDER, 'cmd:scam');
    const [answer] = await photo(ELDER);
    expect(answer.text).toContain('✅');
    expect(jest.mocked(checkScam).mock.calls[0][0].photo).toBeDefined();
  });

  it('checks a risky forwarded message without being asked', async () => {
    jest.mocked(checkScam).mockResolvedValue({ verdict: 'scam', reasons: [], advice: '' });
    const [answer] = await deliver({
      id: 'wamid.fwd1',
      waId: ELDER,
      type: 'text',
      text: fake,
      forwarded: true,
    });
    expect(answer.text).toContain('फॉरवर्ड');
    expect(answer.text).toContain('🚨');
  });

  it('leaves an ordinary forward to the chat', async () => {
    const [reply] = await deliver({
      id: 'wamid.fwd2',
      waId: ELDER,
      type: 'text',
      text: 'सुप्रभात! 🌸 आजचा दिवस आनंदी जावो',
      forwarded: true,
    });
    expect(checkScam).not.toHaveBeenCalled();
    expect(reply.text).toBe('छान!');
  });

  it('uses the warning signs when the AI is off, and never says "safe"', async () => {
    jest.mocked(isClaudeConfigured).mockReturnValue(false);
    await say(ELDER, 'scam');
    const [risky] = await say(ELDER, fake);
    expect(risky.text).toContain('⚠️');
    await say(ELDER, 'scam');
    const [plain] = await say(ELDER, 'उद्या भेटूया');
    expect(plain.text).toContain('🤔');
    await say(ELDER, 'scam');
    const [shot] = await photo(ELDER);
    expect(shot.text).toContain('फॉरवर्ड करा');
  });

  it('falls back to the warning signs when the AI fails', async () => {
    jest.mocked(checkScam).mockRejectedValue(new Error('timeout'));
    await say(ELDER, 'scam');
    const [answer] = await say(ELDER, fake);
    expect(answer.text).toContain('⚠️');
  });
});
