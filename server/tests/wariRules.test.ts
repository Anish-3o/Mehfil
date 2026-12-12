import { WARI_KM, WARI_STOPS } from '../src/culture/wari';
import { YOGA_ROUTINES } from '../src/culture/yoga';
import { parseWalk, progressBar, stopsCrossed, wariPosition } from '../src/domain/wari';

// Stage 5 part B: reading walks, and the road from Alandi to Pandharpur.

describe('reading a walk', () => {
  it.each([
    ['30 मिनिटे', { km: 2, minutes: 30 }],
    ['अर्धा तास चाललो', { km: 2, minutes: 30 }],
    ['1 तास 15 मिनिटे', { km: 5, minutes: 75 }],
    ['एक तास', { km: 4, minutes: 60 }],
    ['आधा घंटा', { km: 2, minutes: 30 }],
    ['2.5 km', { km: 2.5 }],
    ['३००० पावलं', { km: 1.95 }],
    ['4000 steps', { km: 2.6 }],
    ['3000', { km: 1.95 }],
    ['45', { km: 3, minutes: 45 }],
  ])('%s', (text, walk) => {
    expect(parseWalk(text)).toEqual(walk);
  });

  it('caps a single walk and ignores text with no amount', () => {
    expect(parseWalk('300 km')).toEqual({ km: 15 });
    expect(parseWalk('8 hours')?.minutes).toBe(240);
    expect(parseWalk('आज खूप छान वाटलं')).toBeNull();
    expect(parseWalk('0')).toBeNull();
  });
});

describe('the Wari road', () => {
  it('runs from Alandi to Pandharpur, in order', () => {
    expect(WARI_STOPS[0].name.en).toBe('Alandi');
    expect(WARI_STOPS.at(-1)!.name.en).toBe('Pandharpur');
    const kms = WARI_STOPS.map((s) => s.km);
    expect([...kms].sort((a, b) => a - b)).toEqual(kms);
    expect(WARI_KM).toBe(kms.at(-1));
  });

  it('knows where the family is', () => {
    expect(wariPosition(0)).toEqual({ laps: 0, km: 0, reached: 0, next: 1, kmToNext: 22 });
    expect(wariPosition(60)).toMatchObject({ laps: 0, km: 60, reached: 2, next: 3, kmToNext: 12 });
    expect(wariPosition(WARI_KM + 10)).toMatchObject({ laps: 1, km: 10, reached: 0 });
  });

  it('lists the stops passed by a walk, across the end of a Wari', () => {
    expect(stopsCrossed(50, 75)).toEqual([
      { stop: 2, lap: 0 },
      { stop: 3, lap: 0 },
    ]);
    expect(stopsCrossed(50, 53)).toEqual([]);
    expect(stopsCrossed(WARI_KM - 3, WARI_KM + 30)).toEqual([
      { stop: WARI_STOPS.length - 1, lap: 0 },
      { stop: 1, lap: 1 },
    ]);
  });

  it('draws a progress bar', () => {
    expect(progressBar(0)).toBe('🚩░░░░░░░░░░🛕');
    expect(progressBar(WARI_KM / 2)).toBe('🚩▓▓▓▓▓░░░░░🛕');
  });
});

describe('yoga routines', () => {
  it('have every step in every language, and unique ids', () => {
    expect(new Set(YOGA_ROUTINES.map((r) => r.id)).size).toBe(YOGA_ROUTINES.length);
    for (const routine of YOGA_ROUTINES) {
      for (const text of [routine.title, ...routine.steps]) {
        expect(text.mr && text.hi && text.en).toBeTruthy();
      }
    }
  });
});
