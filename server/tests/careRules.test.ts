import {
  dueSlot,
  formatClock,
  mergeTimes,
  normalizeMedicines,
  parseClock,
  remindable,
  scheduleCode,
  slotsOf,
  TIME_CHOICES,
} from '../src/domain/medicines';
import { looksRisky, scamSigns } from '../src/domain/scam';
import { addDays, istMinutes } from '../src/utils/istDate';
import { parseWebhook } from '../src/whatsapp/parser';

// Stage 5: the pure rules behind medicine reminders and the scam check.

describe('reminder times', () => {
  it('reads and formats clock times', () => {
    expect(parseClock('08:30')).toBe(8 * 60 + 30);
    expect(parseClock('8:05')).toBe(8 * 60 + 5);
    expect(parseClock('24:00')).toBeNull();
    expect(parseClock('soon')).toBeNull();
    expect(formatClock('08:30')).toBe('8:30 AM');
    expect(formatClock('13:00')).toBe('1:00 PM');
    expect(formatClock('00:15')).toBe('12:15 AM');
    expect(formatClock('12:00')).toBe('12:00 PM');
  });

  it("puts a person's own times over the defaults, ignoring bad ones", () => {
    expect(mergeTimes({ morning: '07:00', night: 'late' })).toEqual({
      morning: '07:00',
      afternoon: '13:00',
      evening: '18:00',
      night: '21:00',
    });
    expect(mergeTimes(undefined).morning).toBe('08:00');
  });

  it('offers at most 10 times per slot (a WhatsApp list)', () => {
    for (const choices of Object.values(TIME_CHOICES)) {
      expect(choices.length).toBeLessThanOrEqual(10);
      expect(choices.every((c) => parseClock(c) !== null)).toBe(true);
    }
  });

  it('finds the slot that is due, within the window after its time', () => {
    const times = mergeTimes({});
    expect(dueSlot(8 * 60, times, 30)).toBe('morning');
    expect(dueSlot(8 * 60 + 29, times, 30)).toBe('morning');
    expect(dueSlot(8 * 60 + 30, times, 30)).toBeNull();
    expect(dueSlot(7 * 60 + 59, times, 30)).toBeNull();
    expect(dueSlot(21 * 60 + 10, times, 30)).toBe('night');
  });

  it('turns schedule codes into slots and back', () => {
    expect(slotsOf('mn')).toEqual(['morning', 'night']);
    expect(slotsOf('maen')).toEqual(['morning', 'afternoon', 'evening', 'night']);
    expect(slotsOf('xyz')).toBeNull();
    expect(scheduleCode(['morning', 'afternoon', 'night'])).toBe('man');
  });
});

describe('medicines read by the AI', () => {
  it('keeps only well-formed medicines with known values', () => {
    const meds = normalizeMedicines([
      {
        name: ' Amlodipine ',
        dose: '5 mg',
        slots: ['Morning', 'noon'],
        food: 'AFTER',
        duration_days: '30 days',
      },
      { name: 'Paracetamol', slots: [], notes: 'only when needed', duration_days: 0 },
      { name: '', slots: ['morning'] },
      'nonsense',
    ]);
    expect(meds).toEqual([
      {
        name: 'Amlodipine',
        dose: '5 mg',
        slots: ['morning'],
        food: 'after',
        durationDays: 30,
        notes: '',
      },
      {
        name: 'Paracetamol',
        dose: '',
        slots: [],
        food: null,
        durationDays: null,
        notes: 'only when needed',
      },
    ]);
    expect(remindable(meds).map((m) => m.name)).toEqual(['Amlodipine']);
    expect(normalizeMedicines('not a list')).toEqual([]);
  });
});

describe('IST helpers', () => {
  it('gives minutes past midnight in India', () => {
    expect(istMinutes(Date.UTC(2026, 11, 12, 2, 35))).toBe(8 * 60 + 5);
    expect(istMinutes(Date.UTC(2026, 11, 12, 18, 40))).toBe(10);
  });

  it('adds days to a day key, across months and years', () => {
    expect(addDays('2026-12-12', 0)).toBe('2026-12-12');
    expect(addDays('2026-12-30', 4)).toBe('2027-01-03');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
});

describe('scam signs', () => {
  it('spots links and words about money, OTPs, prizes and threats', () => {
    expect(scamSigns('Your KYC is pending, update at http://sbi-kyc.xyz')).toEqual(
      expect.arrayContaining(['link', 'bank']),
    );
    expect(looksRisky('तुम्हाला 25 लाख रुपये लॉटरी लागली आहे')).toBe(true);
    expect(looksRisky('आपका बिजली कनेक्शन आज रात काट दिया जाएगा, तुरंत कॉल करें')).toBe(true);
    expect(looksRisky('Share the OTP to get your refund')).toBe(true);
  });

  it('leaves ordinary forwards alone', () => {
    expect(looksRisky('सुप्रभात! 🌸 आजचा दिवस आनंदी जावो')).toBe(false);
    expect(looksRisky('Happy Diwali to the whole family')).toBe(false);
  });
});

describe('forwarded messages', () => {
  it('are marked by the parser', () => {
    const payload = (context?: object) => ({
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  { id: 'w1', from: '919800000001', type: 'text', text: { body: 'hi' }, context },
                ],
              },
            },
          ],
        },
      ],
    });
    expect(parseWebhook(payload({ forwarded: true }))[0].forwarded).toBe(true);
    expect(parseWebhook(payload({ frequently_forwarded: true }))[0].forwarded).toBe(true);
    expect(parseWebhook(payload())[0].forwarded).toBeUndefined();
  });
});
