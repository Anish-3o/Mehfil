import { CONTENT } from '../src/culture/content';
import { isBirthdayOn, parseBirthday } from '../src/domain/birthday';
import { inactivityLevel, silentDays } from '../src/domain/inactivity';
import { riddleOfTheDay } from '../src/features/games/dailyRiddle';
import { istDay, istDayAfter } from '../src/utils/istDate';

// Stage 2 part B rules that need no database: Indian calendar days, reading birthdays,
// quiet-day levels and the riddle of the day.

const DAY_MS = 24 * 60 * 60 * 1000;

describe('IST days', () => {
  it('follow the Indian calendar, not UTC', () => {
    // 20:00 UTC on 11 Dec is 01:30 on 12 Dec in India.
    expect(istDay(Date.UTC(2026, 11, 11, 20))).toMatchObject({
      year: 2026,
      month: 12,
      day: 12,
      key: '2026-12-12',
    });
    expect(istDay(Date.UTC(2026, 11, 11, 18, 0)).key).toBe('2026-12-11'); // 23:30 IST
  });

  it('count up by one each day', () => {
    const now = Date.UTC(2026, 11, 31, 3);
    expect(istDayAfter(now, 1).index).toBe(istDay(now).index + 1);
    expect(istDayAfter(now, 1).key).toBe('2027-01-01');
  });
});

describe('reading a birthday', () => {
  it.each([
    ['15/8', { day: 15, month: 8 }],
    ['15-08-1952', { day: 15, month: 8 }],
    ['१५/८', { day: 15, month: 8 }],
    ['15 August', { day: 15, month: 8 }],
    ['August 15th', { day: 15, month: 8 }],
    ['१५ ऑगस्ट १९५२', { day: 15, month: 8 }],
    ['2 जनवरी', { day: 2, month: 1 }],
    ['29 फेब्रुवारी', { day: 29, month: 2 }],
    ['1 मे.', { day: 1, month: 5 }],
  ])('%s', (text, expected) => {
    expect(parseBirthday(text)).toEqual(expected);
  });

  it.each(['hello', '31/2', '15', '0/5', '15/13', 'माझा वाढदिवस 15 ऑगस्टला आहे', '15 8 19521'])(
    'not a date: %s',
    (text) => expect(parseBirthday(text)).toBeNull(),
  );

  it('a 29 February birthday falls on 28 February in other years', () => {
    const leap = { day: 29, month: 2 };
    expect(isBirthdayOn(leap, istDay(Date.UTC(2027, 1, 28, 6)))).toBe(true);
    expect(isBirthdayOn(leap, istDay(Date.UTC(2028, 1, 28, 6)))).toBe(false);
    expect(isBirthdayOn(leap, istDay(Date.UTC(2028, 1, 29, 6)))).toBe(true);
  });
});

describe('quiet days', () => {
  const now = Date.UTC(2026, 11, 12, 3);
  const ago = (days: number) => new Date(now - days * DAY_MS);

  it('rise from 0 to 2 as the silence grows', () => {
    expect(inactivityLevel(ago(1), now)).toBe(0);
    expect(inactivityLevel(ago(2.9), now)).toBe(0);
    expect(inactivityLevel(ago(3), now)).toBe(1);
    expect(inactivityLevel(ago(6), now)).toBe(1);
    expect(inactivityLevel(ago(7), now)).toBe(2);
    expect(inactivityLevel(ago(30), now)).toBe(2);
    expect(inactivityLevel(undefined, now)).toBe(0);
    expect(silentDays(ago(3.6), now)).toBe(3);
  });
});

describe('riddle of the day', () => {
  it('is the same all day, and changes the next day', () => {
    const morning = istDay(Date.UTC(2026, 11, 12, 2, 30));
    const evening = istDay(Date.UTC(2026, 11, 12, 16));
    const tomorrow = istDay(Date.UTC(2026, 11, 13, 2, 30));
    expect(riddleOfTheDay('mr', morning)).toBe(riddleOfTheDay('mr', evening));
    expect(riddleOfTheDay('mr', tomorrow)).not.toBe(riddleOfTheDay('mr', morning));
    expect(CONTENT.mr.kodi).toContain(riddleOfTheDay('mr', morning));
  });
});
