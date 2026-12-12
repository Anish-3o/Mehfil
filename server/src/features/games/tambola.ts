import type { Reply } from '../../bot/reply';
import { normalize } from '../../domain/matching';
import {
  CLAIM_POINTS,
  CLAIMS,
  callOrder,
  claimIsValid,
  makeTicket,
  rowNumbers,
  ticketNumbers,
  type Claim,
} from '../../domain/tambola';
import { t, type Language, type MessageKey } from '../../i18n/messages';
import type { UserDoc } from '../../models/User';
import { endGame, stopButton } from './common';

// Voice Tambola, one player against the caller. Each "Next numbers" calls 5 numbers, read
// aloud when the player uses voice. Called numbers are cut on the ticket automatically;
// the player still has to claim each prize. A wrong claim costs nothing (no "bogey").
// Ticket images come in a later stage. Family games: see familyTambola.ts.

const NUMBERS_PER_CALL = 5;

export const CLAIM_NAME: Record<Claim, MessageKey> = {
  jaldi5: 'claimJaldi5',
  top: 'tambolaRowTop',
  middle: 'tambolaRowMiddle',
  bottom: 'tambolaRowBottom',
  full: 'claimFull',
};
export const CLAIM_DESC: Partial<Record<Claim, MessageKey>> = {
  jaldi5: 'claimJaldi5Desc',
  full: 'claimFullDesc',
};

// Typed (or spoken) instead of tapping a button.
const NEXT_WORDS = [
  'next',
  'next numbers',
  'पुढे',
  'पुढचे',
  'पुढचे नंबर',
  'अगला',
  'अगले',
  'अगले नंबर',
  'नंबर',
];
const TICKET_WORDS = ['ticket', 'my ticket', 'तिकीट', 'माझं तिकीट', 'टिकट', 'मेरा टिकट'];
const CLAIM_WORDS: Record<Claim, string[]> = {
  jaldi5: ['jaldi five', 'jaldi 5', 'जलदी ५', 'जलदी पाच', 'जल्दी 5', 'जल्दी पांच', 'जल्दी ५'],
  top: ['top line', 'वरची ओळ', 'पहिली ओळ', 'ऊपर की लाइन', 'पहली लाइन'],
  middle: ['middle line', 'मधली ओळ', 'दुसरी ओळ', 'बीच की लाइन', 'दूसरी लाइन'],
  bottom: ['bottom line', 'खालची ओळ', 'तिसरी ओळ', 'नीचे की लाइन', 'तीसरी लाइन'],
  full: ['full house', 'फुल हाऊस', 'फुल हाउस'],
};
const inWords = (words: string[], text: string) => words.map(normalize).includes(normalize(text));

const buttons = (language: Language) => [
  { id: 'tambola:next', title: t(language, 'btnNextNumbers') },
  { id: 'tambola:claim', title: t(language, 'btnClaim') },
  { id: 'tambola:ticket', title: t(language, 'btnTicket') },
];

interface TambolaState {
  ticket: number[];
  calls: number[];
  called: number;
  claims: string[];
  score: number;
}

function state(user: UserDoc): TambolaState {
  const game = user.activeGame!;
  return {
    ticket: game.ticket ?? [],
    calls: game.calls ?? [],
    called: game.called ?? 0,
    claims: game.claims ?? [],
    score: game.score,
  };
}

const calledSet = (s: { calls: number[]; called: number }) => new Set(s.calls.slice(0, s.called));

/** The ticket as three rows; called numbers are struck through (cut). */
export function ticketText(
  s: { ticket: number[]; calls: number[]; called: number },
  language: Language,
): string {
  const called = calledSet(s);
  const rows = (['tambolaRowTop', 'tambolaRowMiddle', 'tambolaRowBottom'] as const).map(
    (label, row) =>
      `${t(language, label)}: ` +
      rowNumbers(s.ticket, row)
        .map((n) => (called.has(n) ? `~${n}~` : String(n)))
        .join(' · '),
  );
  const marked = ticketNumbers(s.ticket).filter((n) => called.has(n)).length;
  return `${rows.join('\n')}\n${t(language, 'tambolaMarked', { marked })}`;
}

export async function startTambola(user: UserDoc, language: Language): Promise<Reply[]> {
  user.set('activeGame', {
    game: 'tambola',
    ticket: makeTicket(),
    calls: callOrder(),
    called: 0,
    claims: [],
    score: 0,
    startedAt: new Date(),
  });
  await user.save();
  return [
    {
      text: t(language, 'tambolaStart', { ticket: ticketText(state(user), language) }),
      buttons: buttons(language),
    },
  ];
}

export async function callNumbers(user: UserDoc, language: Language): Promise<Reply[]> {
  const s = state(user);
  if (s.called >= s.calls.length) {
    return endTambola(user, false, language, (total) =>
      t(language, 'tambolaAllCalled', { score: s.score, total }),
    );
  }
  const batch = s.calls.slice(s.called, s.called + NUMBERS_PER_CALL);
  user.set('activeGame.called', s.called + batch.length);
  await user.save();

  const onTicket = new Set(ticketNumbers(s.ticket));
  const hits = batch.filter((n) => onTicket.has(n)).length;
  const text =
    t(language, 'tambolaCalled', { numbers: batch.join(', ') }) +
    '\n' +
    (hits ? t(language, 'tambolaHits', { count: hits }) : t(language, 'tambolaNoHits'));
  return [{ text, buttons: buttons(language), speak: true }];
}

export function showTicket(user: UserDoc, language: Language): Reply[] {
  return [{ text: ticketText(state(user), language), buttons: buttons(language) }];
}

/** The list of prizes not yet claimed, plus "Stop game". */
export function claimMenu(user: UserDoc, language: Language): Reply[] {
  const claimed = state(user).claims;
  const rows = CLAIMS.filter((c) => !claimed.includes(c)).map((c) => ({
    id: `claim:${c}`,
    title: t(language, CLAIM_NAME[c]),
    description: CLAIM_DESC[c] ? t(language, CLAIM_DESC[c]) : undefined,
  }));
  return [
    {
      text: t(language, 'tambolaClaimAsk'),
      list: {
        button: t(language, 'tambolaClaimButton'),
        rows: [...rows, { ...stopButton(language) }],
      },
    },
  ];
}

export async function claimPrize(
  user: UserDoc,
  claim: Claim,
  language: Language,
): Promise<Reply[]> {
  const s = state(user);
  const name = t(language, CLAIM_NAME[claim]);
  if (s.claims.includes(claim)) {
    return [
      { text: t(language, 'tambolaAlreadyClaimed', { claim: name }), buttons: buttons(language) },
    ];
  }
  if (!claimIsValid(claim, s.ticket, calledSet(s))) {
    return [
      {
        text: t(language, 'tambolaClaimTooEarly', { claim: name }),
        buttons: buttons(language),
        speak: true,
      },
    ];
  }

  const points = CLAIM_POINTS[claim];
  const score = s.score + points;
  user.set('activeGame.score', score);
  user.set('activeGame.claims', [...s.claims, claim]);
  const ok = t(language, 'tambolaClaimOk', { claim: name, points });
  if (claim === 'full') {
    return endTambola(
      user,
      true,
      language,
      (total) => `${ok}\n${t(language, 'tambolaFullHouse', { score, total })}`,
    );
  }
  await user.save();
  return [{ text: ok, buttons: buttons(language), speak: true }];
}

export type TambolaWord = { kind: 'next' } | { kind: 'ticket' } | { kind: 'claim'; claim: Claim };

/** What typed or spoken words during Tambola ask for, or null when it is just chat. */
export function tambolaWord(text: string): TambolaWord | null {
  if (inWords(NEXT_WORDS, text)) return { kind: 'next' };
  if (inWords(TICKET_WORDS, text)) return { kind: 'ticket' };
  const claim = CLAIMS.find((c) => inWords(CLAIM_WORDS[c], text));
  return claim ? { kind: 'claim', claim } : null;
}

/** Typed or spoken words during Tambola; null when it is just chat. */
export function tambolaWords(
  user: UserDoc,
  text: string,
  language: Language,
): Promise<Reply[]> | null {
  const word = tambolaWord(text);
  if (word?.kind === 'next') return callNumbers(user, language);
  if (word?.kind === 'ticket') return Promise.resolve(showTicket(user, language));
  return word ? claimPrize(user, word.claim, language) : null;
}

function endTambola(
  user: UserDoc,
  fullHouse: boolean,
  language: Language,
  message: (total: number) => string,
): Promise<Reply[]> {
  const game = user.activeGame!;
  return endGame(
    user,
    { itemId: 'tambola', correct: fullHouse, attempts: game.called ?? 0, points: game.score },
    language,
    message,
  );
}
