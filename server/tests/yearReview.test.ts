import {
  reviewYear,
  runYearReview,
  yearCard,
  yearStats,
  type YearStats,
} from '../src/features/family/yearReview';
import { Exercise } from '../src/models/Exercise';
import { Family } from '../src/models/Family';
import { GameResult } from '../src/models/GameResult';
import { Keepsake } from '../src/models/Keepsake';
import { Story } from '../src/models/Story';
import { Ukhana } from '../src/models/Ukhana';
import {
  CHILD,
  ELDER,
  runJob,
  say,
  setUp,
  tap,
  useConversationMocks,
  userOf,
} from './helpers/conversation';
import { useTestDb } from './helpers/db';

// Stage 7: Year in Review. Kamla (ELDER) and her son Ravi (CHILD).

jest.mock('../src/whatsapp/client');
jest.mock('../src/ai/sarvam');
jest.mock('../src/ai/companion');

useTestDb();
useConversationMocks();

const ist = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d, 4, 0); // 9:30 am IST

describe('which year', () => {
  it('is this year, or last year in early January', () => {
    expect(reviewYear(ist(2026, 12, 12))).toBe(2026);
    expect(reviewYear(ist(2027, 1, 10))).toBe(2026);
    expect(reviewYear(ist(2027, 1, 20))).toBe(2027);
  });

  it('a year with nothing in it gets a warm start instead', () => {
    const empty: YearStats = {
      year: 2026,
      games: 0,
      points: 0,
      top: null,
      ukhane: 0,
      bestUkhana: null,
      keepsakes: 0,
      loved: null,
      memories: 0,
      radioShows: 0,
      wariKm: 0,
      yoga: 0,
    };
    expect(yearCard(empty, 'en').text).toContain('only just began in 2026');
  });
});

describe('the family year', () => {
  beforeEach(async () => {
    await setUp(ELDER, 'Kamla', 'elder');
    const { code } = await Family.findById((await userOf(ELDER)).familyId).orFail();
    await say(CHILD, `JOIN ${code}`);
    await tap(CHILD, 'lang:mr');
    await tap(CHILD, 'consent:yes');
    await say(CHILD, 'Ravi');

    const familyId = (await userOf(ELDER)).familyId;
    // Dated in the year under review, so the tests also pass in early January.
    const at = new Date(Date.UTC(reviewYear(), 5, 15));
    const lastYear = new Date(Date.UTC(reviewYear() - 1, 5, 1));
    const game = (waId: string, points: number, createdAt?: Date) => ({
      waId,
      familyId,
      game: 'kodi',
      itemId: 'k1',
      correct: true,
      attempts: 1,
      points,
      createdAt: createdAt ?? at,
    });
    await GameResult.create([
      game(ELDER, 30),
      game(ELDER, 20),
      game(CHILD, 10),
      game(CHILD, 500, lastYear), // last year: not counted
    ]);
    await Ukhana.create([
      {
        waId: ELDER,
        familyId,
        text: 'चांदीच्या ताटात...',
        score: 8,
        votes: [{ waId: CHILD, stars: 3 }],
        createdAt: at,
      },
      { waId: ELDER, familyId, text: 'दुसरा उखाणा', score: 9, createdAt: at },
    ]);
    await Keepsake.create([
      { waId: ELDER, familyId, kind: 'ovi', title: 'दळणाची ओवी', hearts: [CHILD], createdAt: at },
      { waId: ELDER, familyId, kind: 'recipe', title: 'पुरणपोळी', hearts: [], createdAt: at },
    ]);
    await Story.create({
      waId: ELDER,
      familyId,
      questionId: 'q-first-job',
      answer: 'शाळेत',
      createdAt: at,
    });
    await Exercise.create([
      { waId: ELDER, familyId, kind: 'walk', day: '2026-06-01', km: 200, createdAt: at },
      { waId: CHILD, familyId, kind: 'walk', day: '2026-06-02', km: 60, createdAt: at },
      { waId: ELDER, familyId, kind: 'yoga', day: '2026-06-03', minutes: 5, createdAt: at },
    ]);
  });

  it('counts the year for the whole family', async () => {
    const stats = await yearStats(await userOf(CHILD), reviewYear());
    expect(stats).toMatchObject({
      games: 3,
      points: 60,
      top: { name: 'Kamla', points: 50 },
      ukhane: 2,
      bestUkhana: { name: 'Kamla', stars: 3 },
      keepsakes: 2,
      loved: { name: 'Kamla', title: 'दळणाची ओवी', hearts: 1 },
      memories: 1,
      wariKm: 260,
      yoga: 1,
    });
  });

  it('"वर्ष" shows the card', async () => {
    const [card] = await say(ELDER, 'वर्ष');
    expect(card.text).toContain('Kamla (50 गुण)');
    expect(card.text).toContain('चांदीच्या ताटात');
    expect(card.text).toContain('दळणाची ओवी');
    expect(card.text).toContain('260 किमी');
    expect(card.text).toContain('पंढरपूर');
    expect(card.ids).toEqual(['cmd:treasure', 'cmd:message']);
  });

  it('goes to everyone on 31 December, once', async () => {
    const year = reviewYear();
    const dec31 = ist(year, 12, 31);
    const { result, sent } = await runJob(() => runYearReview(dec31));
    expect(result).toMatchObject({ people: 2, families: 1, sent: 2 });
    expect(sent.map((s) => s.to).sort()).toEqual([ELDER, CHILD].sort());
    expect((await runJob(() => runYearReview(dec31))).sent).toHaveLength(0);
    expect((await runJob(() => runYearReview(ist(year, 12, 30)))).result).toEqual({ people: 0 });
  });
});
