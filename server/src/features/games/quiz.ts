import { randomInt } from 'node:crypto';
import type { Reply } from '../../bot/reply';
import { CONTENT, findItem, type GameItem, type QuizKind } from '../../culture/content';
import { firstLetter, isGiveUp, matchesAnswer } from '../../domain/matching';
import { t, type Language } from '../../i18n/messages';
import type { UserDoc } from '../../models/User';
import { endGame } from './common';

// Kodi (riddles) and Mhani (finish the proverb). One question at a time: the next message
// is taken as the answer. Two tries: 10 points on the first, 5 on the second, then the
// answer is shown. Saying "माहित नाही" (I don't know) shows it straight away.

const POINTS_FIRST_TRY = 10;
const POINTS_SECOND_TRY = 5;
const MAX_TRIES = 2;
// How many recent items to avoid repeating.
const RECENT_LIMIT = 30;

const QUESTION_KEY = { kodi: 'kodiQuestion', mhani: 'mhaniQuestion' } as const;

const revealButton = (language: Language) => ({
  id: 'game:reveal',
  title: t(language, 'btnReveal'),
});

export async function startQuiz(
  user: UserDoc,
  kind: QuizKind,
  language: Language,
): Promise<Reply[]> {
  const items = CONTENT[language][kind];
  const fresh = items.filter((item) => !user.recentItems.includes(item.id));
  const pool = fresh.length > 0 ? fresh : items; // played them all: start again
  const item = pool[randomInt(pool.length)];

  await setQuizItem(user, kind, item);
  return [quizQuestion(t(language, QUESTION_KEY[kind], { question: item.question }), language)];
}

/** Makes `item` the question being asked (saved), and remembers it as recently played. */
export async function setQuizItem(user: UserDoc, kind: QuizKind, item: GameItem): Promise<void> {
  user.set('activeGame', { game: kind, itemId: item.id, attempts: 0, startedAt: new Date() });
  user.recentItems = [...user.recentItems.filter((id) => id !== item.id), item.id].slice(
    -RECENT_LIMIT,
  );
  await user.save();
}

/** A question message, with the "Show answer" button. */
export const quizQuestion = (text: string, language: Language): Reply => ({
  text,
  buttons: [revealButton(language)],
  speak: true,
});

export async function answerQuiz(
  user: UserDoc,
  said: string,
  language: Language,
): Promise<Reply[]> {
  const game = user.activeGame!;
  const item = findItem(game.itemId!)!;
  const attempts = game.attempts + 1;

  if (matchesAnswer(said, item.answers)) {
    const points = attempts === 1 ? POINTS_FIRST_TRY : POINTS_SECOND_TRY;
    return endGame(user, { itemId: item.id, correct: true, attempts, points }, language, (total) =>
      t(language, 'correct', { points, total }),
    );
  }
  if (attempts < MAX_TRIES && !isGiveUp(said)) {
    user.set('activeGame.attempts', attempts);
    await user.save();
    return [
      {
        text: t(language, 'tryAgain', { hint: firstLetter(item.answers[0]) }),
        buttons: [revealButton(language)],
        speak: true,
      },
    ];
  }
  return reveal(user, attempts, language);
}

/** The "Show answer" button. */
export function revealQuiz(user: UserDoc, language: Language): Promise<Reply[]> {
  return reveal(user, user.activeGame!.attempts, language);
}

function reveal(user: UserDoc, attempts: number, language: Language): Promise<Reply[]> {
  const item = findItem(user.activeGame!.itemId!)!;
  return endGame(user, { itemId: item.id, correct: false, attempts, points: 0 }, language, () =>
    t(language, 'reveal', { answer: item.display }),
  );
}
