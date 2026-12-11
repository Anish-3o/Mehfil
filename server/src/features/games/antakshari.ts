import { randomInt } from 'node:crypto';
import type { Reply } from '../../bot/reply';
import { SONGS, songTitle, type Song } from '../../culture/songs';
import { firstSound, lastLetterToShow, looksLikeSong, soundKey } from '../../domain/antakshari';
import { isGiveUp, normalize } from '../../domain/matching';
import { t, type Language } from '../../i18n/messages';
import type { UserDoc } from '../../models/User';
import { endGame, stopButton } from './common';

// Antakshari with the bot. The bot names a song; the player answers (typed or sung) with a
// song starting with its last letter; then the bot answers the player's last letter, and
// so on. The player wins when the bot has no song for a letter, or after 8 songs.
// Two wrong letters in a row, or "I don't know", ends the round.

const POINTS_PER_SONG = 5;
const WIN_BONUS = 10;
const CHAMPION_SONGS = 8;
const MAX_TRIES = 2;

/** The sound to match for a letter as shown: "ल" → "l", "ख" → "k", "A" → "a". */
const soundOf = (letter: string) => soundKey(letter)[0] ?? '';

function pickSong(language: Language, letter: string, used: string[]): Song | undefined {
  const sound = soundOf(letter);
  const options = SONGS[language].filter(
    (song) => !used.includes(song.id) && firstSound(songTitle(song, language)) === sound,
  );
  return options.length ? options[randomInt(options.length)] : undefined;
}

export async function startAntakshari(user: UserDoc, language: Language): Promise<Reply[]> {
  const songs = SONGS[language];
  const song = songs[randomInt(songs.length)];
  const title = songTitle(song, language);
  const letter = lastLetterToShow(title);

  user.set('activeGame', {
    game: 'antakshari',
    letter,
    used: [song.id],
    turns: 0,
    attempts: 0,
    score: 0,
    startedAt: new Date(),
  });
  await user.save();
  return [
    {
      text: t(language, 'antakshariStart', { song: title, letter }),
      buttons: [stopButton(language)],
      speak: true,
    },
  ];
}

export async function answerAntakshari(
  user: UserDoc,
  said: string,
  language: Language,
): Promise<Reply[]> {
  const game = user.activeGame!;
  const letter = game.letter!;
  const used = game.used ?? [];
  const turns = game.turns ?? 0;

  if (isGiveUp(said)) return lost(user, language);
  if (!looksLikeSong(said)) {
    return [
      { text: t(language, 'antakshariTooShort', { letter }), buttons: [stopButton(language)] },
    ];
  }
  // The player's own songs are remembered by their words, so they cannot be repeated.
  const sungId = `u:${normalize(said).slice(0, 60)}`;
  if (used.includes(sungId)) {
    return [{ text: t(language, 'antakshariRepeat', { letter }), buttons: [stopButton(language)] }];
  }
  if (firstSound(said) !== soundOf(letter)) {
    const attempts = game.attempts + 1;
    if (attempts >= MAX_TRIES) return lost(user, language);
    user.set('activeGame.attempts', attempts);
    await user.save();
    return [
      {
        text: t(language, 'antakshariWrongLetter', { letter }),
        buttons: [stopButton(language)],
        speak: true,
      },
    ];
  }

  // A good song.
  const score = game.score + POINTS_PER_SONG;
  const sung = turns + 1;
  if (sung >= CHAMPION_SONGS) {
    return won(user, score, sung, language, (total) =>
      t(language, 'antakshariChampion', { turns: sung, score: score + WIN_BONUS, total }),
    );
  }

  const playerLetter = lastLetterToShow(said);
  const reply = pickSong(language, playerLetter, used);
  if (!reply) {
    return won(user, score, sung, language, (total) =>
      t(language, 'antakshariBotStuck', { letter: playerLetter, score: score + WIN_BONUS, total }),
    );
  }

  const title = songTitle(reply, language);
  const next = lastLetterToShow(title);
  user.set('activeGame.letter', next);
  user.set('activeGame.used', [...used, sungId, reply.id]);
  user.set('activeGame.turns', sung);
  user.set('activeGame.attempts', 0);
  user.set('activeGame.score', score);
  await user.save();
  return [
    {
      text: t(language, 'antakshariNext', { song: title, letter: next }),
      buttons: [stopButton(language)],
      speak: true,
    },
  ];
}

function won(
  user: UserDoc,
  score: number,
  sung: number,
  language: Language,
  message: (total: number) => string,
): Promise<Reply[]> {
  return endGame(
    user,
    { itemId: 'antakshari', correct: true, attempts: sung, points: score + WIN_BONUS },
    language,
    message,
  );
}

/** The player is stuck: end the round, and show a song they could have sung. */
function lost(user: UserDoc, language: Language): Promise<Reply[]> {
  const game = user.activeGame!;
  const letter = game.letter!;
  const example = pickSong(language, letter, []);
  return endGame(
    user,
    { itemId: 'antakshari', correct: false, attempts: game.turns ?? 0, points: game.score },
    language,
    (total) =>
      t(language, 'antakshariOver', {
        letter,
        example: example
          ? t(language, 'antakshariExample', { song: songTitle(example, language) })
          : '',
        score: game.score,
        total,
      }),
  );
}
