import { randomInt } from 'node:crypto';
import { judgeUkhana } from '../../ai/judge';
import type { Reply } from '../../bot/reply';
import { UKHANE_EXAMPLES } from '../../culture/ukhane';
import { isGiveUp } from '../../domain/matching';
import { t, type Language } from '../../i18n/messages';
import type { UserDoc } from '../../models/User';
import { familyMembers } from '../family/members';
import { shareUkhana } from '../family/ukhaneVotes';
import { endGame, stopButton, stopGame } from './common';

// Ukhane: the player says an ukhana (typed or spoken), Claude scores it 1–10 with a warm
// comment, and the score becomes points. If the message is not an ukhana, they get one
// more try. A real ukhana is shared with the family, who vote for it with stars
// (features/family/ukhaneVotes.ts).

const MAX_TRIES = 2;

export async function startUkhane(user: UserDoc, language: Language): Promise<Reply[]> {
  user.set('activeGame', { game: 'ukhane', attempts: 0, score: 0, startedAt: new Date() });
  await user.save();
  const example = UKHANE_EXAMPLES[randomInt(UKHANE_EXAMPLES.length)];
  // Say up front that the family will hear it.
  const shared = (await familyMembers(user)).length > 0;
  return [
    {
      text:
        t(language, 'ukhaneStart', { example }) +
        (shared ? `\n${t(language, 'ukhaneFamilyNote')}` : ''),
      buttons: [stopButton(language)],
      speak: true,
    },
  ];
}

export async function answerUkhane(
  user: UserDoc,
  said: string,
  language: Language,
  voice?: { data: Buffer; mimeType: string },
): Promise<Reply[]> {
  if (isGiveUp(said)) return stopGame(user, language);

  const verdict = await judgeUkhana(said, language);
  if (!verdict) {
    return [{ text: t(language, 'ukhaneNoJudge'), buttons: [stopButton(language)] }];
  }

  const attempts = user.activeGame!.attempts + 1;
  if (verdict.isUkhana) {
    const shared = await shareUkhana(user, { text: said, score: verdict.score, voice });
    return endGame(
      user,
      { itemId: 'ukhane', correct: true, attempts, points: verdict.score },
      language,
      (total) =>
        t(language, 'ukhaneScore', { comment: verdict.comment, score: verdict.score, total }) +
        (shared ? `\n\n${t(language, 'ukhaneShared')}` : ''),
    );
  }
  if (attempts < MAX_TRIES) {
    user.set('activeGame.attempts', attempts);
    await user.save();
    return [
      {
        text: t(language, 'ukhaneTryAgain', { comment: verdict.comment }),
        buttons: [stopButton(language)],
        speak: true,
      },
    ];
  }
  return endGame(
    user,
    { itemId: 'ukhane', correct: false, attempts, points: 0 },
    language,
    () => verdict.comment,
  );
}
