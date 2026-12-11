import type { Reply } from '../../bot/reply';
import { findItem } from '../../culture/content';
import { CLAIMS, type Claim } from '../../domain/tambola';
import type { Language } from '../../i18n/messages';
import { GAMES, type GameKind, type UserDoc } from '../../models/User';
import { answerAntakshari, startAntakshari } from './antakshari';
import { GAME_EXPIRES_MS, stopGame } from './common';
import { answerQuiz, revealQuiz, startQuiz } from './quiz';
import {
  callNumbers,
  claimMenu,
  claimPrize,
  showTicket,
  startTambola,
  tambolaWords,
} from './tambola';
import { answerUkhane, startUkhane } from './ukhane';

// One entry point for all games, used by the router.

export function hasActiveGame(user: UserDoc): boolean {
  const game = user.activeGame;
  if (!game || Date.now() - game.startedAt.getTime() >= GAME_EXPIRES_MS) return false;
  switch (game.game) {
    case 'kodi':
    case 'mhani':
      return Boolean(game.itemId && findItem(game.itemId));
    case 'antakshari':
      return Boolean(game.letter);
    case 'tambola':
      return game.ticket?.length === 27 && game.calls?.length === 90;
    default:
      return true;
  }
}

export function startGame(user: UserDoc, kind: GameKind, language: Language): Promise<Reply[]> {
  switch (kind) {
    case 'kodi':
    case 'mhani':
      return startQuiz(user, kind, language);
    case 'antakshari':
      return startAntakshari(user, language);
    case 'ukhane':
      return startUkhane(user, language);
    case 'tambola':
      return startTambola(user, language);
  }
}

/**
 * A typed or spoken message while a game is on. Null means "not part of the game" (only
 * Tambola has those: anything that is not a Tambola word goes to the chat).
 */
export function playTurn(user: UserDoc, text: string, language: Language): Promise<Reply[]> | null {
  switch (user.activeGame!.game) {
    case 'kodi':
    case 'mhani':
      return answerQuiz(user, text, language);
    case 'antakshari':
      return answerAntakshari(user, text, language);
    case 'ukhane':
      return answerUkhane(user, text, language);
    case 'tambola':
      return tambolaWords(user, text, language);
    default:
      return null;
  }
}

/** A tapped game button, or null if it is not one (or belongs to a game that is over). */
export async function gameButton(
  user: UserDoc,
  buttonId: string,
  language: Language,
): Promise<Reply[] | null> {
  if (buttonId.startsWith('game:more:')) {
    const kind = buttonId.slice('game:more:'.length);
    return (GAMES as readonly string[]).includes(kind)
      ? startGame(user, kind as GameKind, language)
      : null;
  }
  if (!hasActiveGame(user)) return null;
  const game = user.activeGame!.game;

  if (buttonId === 'game:stop') return stopGame(user, language);
  if (buttonId === 'game:reveal' && (game === 'kodi' || game === 'mhani')) {
    return revealQuiz(user, language);
  }
  if (game === 'tambola') {
    if (buttonId === 'tambola:next') return callNumbers(user, language);
    if (buttonId === 'tambola:ticket') return showTicket(user, language);
    if (buttonId === 'tambola:claim') return claimMenu(user, language);
    const claim = buttonId.startsWith('claim:') ? buttonId.slice('claim:'.length) : '';
    if ((CLAIMS as readonly string[]).includes(claim)) {
      return claimPrize(user, claim as Claim, language);
    }
  }
  return null;
}
