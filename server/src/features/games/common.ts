import type { Reply } from '../../bot/reply';
import { t, type Language } from '../../i18n/messages';
import { GameResult } from '../../models/GameResult';
import type { UserDoc } from '../../models/User';

// What every game shares: buttons, and ending a game (points, result record, "play again").

// An unfinished game is forgotten after 12 hours, so tomorrow's chat is not taken as an
// answer to yesterday's riddle.
export const GAME_EXPIRES_MS = 12 * 60 * 60 * 1000;

export const stopButton = (language: Language) => ({
  id: 'game:stop',
  title: t(language, 'btnStop'),
});

export interface GameOutcome {
  /** What was played: a riddle id, or the game's name for games without items. */
  itemId: string;
  correct: boolean;
  attempts: number;
  points: number;
}

/**
 * Ends the current game: adds the points, records the result, and returns the closing
 * message (made with the new total) followed by "play again?".
 */
export async function endGame(
  user: UserDoc,
  outcome: GameOutcome,
  language: Language,
  message: (total: number) => string,
): Promise<Reply[]> {
  const kind = user.activeGame!.game;
  user.set('activeGame', undefined);
  user.points += outcome.points;
  await user.save();
  await GameResult.create({ waId: user.waId, familyId: user.familyId, game: kind, ...outcome });

  return [
    { text: message(user.points), speak: true },
    {
      text: t(language, 'playAgain'),
      buttons: [
        { id: `game:more:${kind}`, title: t(language, 'btnMore') },
        { id: 'cmd:menu', title: t(language, 'btnMenu') },
      ],
    },
  ];
}

/** The "Stop game" button: keep the points earned so far. */
export function stopGame(user: UserDoc, language: Language): Promise<Reply[]> {
  const game = user.activeGame!;
  return endGame(
    user,
    {
      itemId: game.itemId ?? game.game,
      correct: false,
      attempts: game.attempts,
      points: game.score,
    },
    language,
    (total) => t(language, 'gameStopped', { score: game.score, total }),
  );
}
