import type { Reply } from '../../bot/reply';
import { t, type Language } from '../../i18n/messages';
import { GameResult } from '../../models/GameResult';
import { User, type UserDoc } from '../../models/User';
import { voteStars } from './ukhaneVotes';

// The family points board: everyone's game points (and stars from ukhane votes) over the
// last 7 days, so grandchildren
// and Aaji can compete. Elders often win, which is the point.

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const MEDALS = ['🥇', '🥈', '🥉'];

export async function leaderboard(
  user: UserDoc,
  language: Language,
  now = Date.now(),
): Promise<Reply[]> {
  const people = user.familyId
    ? await User.find({ familyId: user.familyId, step: 'done' })
    : [user];
  const totals = await GameResult.aggregate<{ _id: string; points: number }>([
    {
      $match: {
        waId: { $in: people.map((p) => p.waId) },
        createdAt: { $gte: new Date(now - WEEK_MS) },
      },
    },
    { $group: { _id: '$waId', points: { $sum: '$points' } } },
  ]);
  const pointsOf = new Map(totals.map((row) => [row._id, row.points]));
  // Stars from family votes on ukhane count as points too.
  if (user.familyId) {
    const stars = await voteStars(user.familyId, new Date(now - WEEK_MS));
    for (const [waId, n] of stars) pointsOf.set(waId, (pointsOf.get(waId) ?? 0) + n);
  }

  const ranked = people
    .map((p) => ({
      name: p.name ?? '',
      points: pointsOf.get(p.waId) ?? 0,
      me: p.waId === user.waId,
    }))
    .sort((a, b) => b.points - a.points);
  if (ranked.every((r) => r.points === 0)) return [{ text: t(language, 'leaderboardEmpty') }];

  const lines = ranked.map(
    (r, i) =>
      `${MEDALS[i] ?? '▫️'} ${r.name}${r.me ? ` (${t(language, 'you')})` : ''}: ${r.points}`,
  );
  return [{ text: `${t(language, 'leaderboardTitle')}\n\n${lines.join('\n')}` }];
}
