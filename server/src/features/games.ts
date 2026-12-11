import { randomInt } from 'node:crypto';
import type { Reply } from '../bot/reply';
import { CONTENT, findItem, type GameItem } from '../culture/content';
import { firstLetter, isGiveUp, matchesAnswer } from '../domain/matching';
import { t, type Language } from '../i18n/messages';
import { GameResult } from '../models/GameResult';
import type { GameKind, UserDoc } from '../models/User';

// Kodi (riddles) and Mhani (finish the proverb). One question at a time: the next message
// is taken as the answer. Two tries: 10 points on the first, 5 on the second, then the
// answer is shown. Saying "माहित नाही" (I don't know) shows it straight away.

const POINTS_FIRST_TRY = 10;
const POINTS_SECOND_TRY = 5;
const MAX_TRIES = 2;
// An unanswered question is forgotten after 12 hours, so tomorrow's chat is not taken
// as an answer to yesterday's riddle.
const GAME_EXPIRES_MS = 12 * 60 * 60 * 1000;
// How many recent items to avoid repeating.
const RECENT_LIMIT = 30;

const QUESTION_KEY = { kodi: 'kodiQuestion', mhani: 'mhaniQuestion' } as const;

export function hasActiveGame(user: UserDoc): boolean {
  const game = user.activeGame;
  return Boolean(
    game && Date.now() - game.startedAt.getTime() < GAME_EXPIRES_MS && findItem(game.itemId),
  );
}

export async function startGame(
  user: UserDoc,
  kind: GameKind,
  language: Language,
): Promise<Reply[]> {
  const items = CONTENT[language][kind];
  const fresh = items.filter((item) => !user.recentItems.includes(item.id));
  const pool = fresh.length > 0 ? fresh : items; // played them all: start again
  const item = pool[randomInt(pool.length)];

  user.set('activeGame', { game: kind, itemId: item.id, attempts: 0, startedAt: new Date() });
  user.recentItems = [...user.recentItems.filter((id) => id !== item.id), item.id].slice(
    -RECENT_LIMIT,
  );
  await user.save();

  return [
    {
      text: t(language, QUESTION_KEY[kind], { question: item.question }),
      buttons: [{ id: 'game:reveal', title: t(language, 'btnReveal') }],
      speak: true,
    },
  ];
}

export async function answerGame(
  user: UserDoc,
  said: string,
  language: Language,
): Promise<Reply[]> {
  const game = user.activeGame!;
  const item = findItem(game.itemId)!;
  const attempts = game.attempts + 1;

  if (matchesAnswer(said, item.answers)) {
    const points = attempts === 1 ? POINTS_FIRST_TRY : POINTS_SECOND_TRY;
    return finish(user, item, game.game, { correct: true, attempts, points }, language);
  }
  if (attempts < MAX_TRIES && !isGiveUp(said)) {
    user.set('activeGame.attempts', attempts);
    await user.save();
    return [
      {
        text: t(language, 'tryAgain', { hint: firstLetter(item.answers[0]) }),
        buttons: [{ id: 'game:reveal', title: t(language, 'btnReveal') }],
        speak: true,
      },
    ];
  }
  return finish(user, item, game.game, { correct: false, attempts, points: 0 }, language);
}

/** The "Show answer" button. */
export async function revealAnswer(user: UserDoc, language: Language): Promise<Reply[] | null> {
  if (!hasActiveGame(user)) return null;
  const game = user.activeGame!;
  const item = findItem(game.itemId)!;
  return finish(
    user,
    item,
    game.game,
    { correct: false, attempts: game.attempts, points: 0 },
    language,
  );
}

async function finish(
  user: UserDoc,
  item: GameItem,
  kind: GameKind,
  result: { correct: boolean; attempts: number; points: number },
  language: Language,
): Promise<Reply[]> {
  user.set('activeGame', undefined);
  user.points += result.points;
  await user.save();
  await GameResult.create({
    waId: user.waId,
    familyId: user.familyId,
    game: kind,
    itemId: item.id,
    ...result,
  });

  const outcome = result.correct
    ? t(language, 'correct', { points: result.points, total: user.points })
    : t(language, 'reveal', { answer: item.display });
  return [
    { text: outcome, speak: true },
    {
      text: t(language, 'playAgain'),
      buttons: [
        { id: `game:more:${kind}`, title: t(language, 'btnMore') },
        { id: 'cmd:menu', title: t(language, 'btnMenu') },
      ],
    },
  ];
}
