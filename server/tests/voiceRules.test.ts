import { nextBirthday, parseFutureDate, yearsAfter } from '../src/domain/dates';
import { istDay } from '../src/utils/istDate';

// Stage 4 date rules for time capsules (no database).

const today = istDay(Date.UTC(2026, 11, 12, 6)); // 12 Dec 2026, IST

describe('time capsule dates', () => {
  it.each([
    ['15/8/2031', '2031-08-15'],
    ['१५ ऑगस्ट २०३१', '2031-08-15'],
    ['1 January 30', '2030-01-01'],
    ['29/2/2028', '2028-02-29'],
  ])('reads %s', (text, key) => expect(parseFutureDate(text, today)).toBe(key));

  it.each(['15/8', '12/12/2026', '1/1/2020', '29/2/2027', '1/1/2090', 'next year'])(
    'refuses %s (no year, not in the future, not real, or too far)',
    (text) => expect(parseFutureDate(text, today)).toBeNull(),
  );

  it('counts years from today, and finds the next birthday', () => {
    expect(yearsAfter(today, 5)).toBe('2031-12-12');
    expect(yearsAfter(istDay(Date.UTC(2028, 1, 29, 6)), 1)).toBe('2029-02-28');
    expect(nextBirthday({ day: 15, month: 8 }, today)).toBe('2027-08-15');
    expect(nextBirthday({ day: 25, month: 12 }, today)).toBe('2026-12-25');
    expect(nextBirthday({ day: 12, month: 12 }, today)).toBe('2027-12-12'); // today: next year
  });

  it('knows the weekday in India', () => {
    expect(istDay(Date.UTC(2026, 11, 16, 3)).weekday).toBe(3); // Wednesday
    expect(istDay(Date.UTC(2026, 11, 15, 20)).weekday).toBe(3); // Tue 20:00 UTC = Wed 01:30 IST
  });
});
