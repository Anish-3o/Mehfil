import { isValidObjectId, type HydratedDocument, type InferSchemaType, type Types } from 'mongoose';
import type { Reply } from '../../bot/reply';
import { languageOf, notify, sendIfOpen } from '../../bot/notify';
import {
  CLAIM_POINTS,
  CLAIMS,
  callOrder,
  claimIsValid,
  makeTicket,
  ticketNumbers,
  type Claim,
} from '../../domain/tambola';
import { t, type Language } from '../../i18n/messages';
import { FamilyTambola } from '../../models/FamilyTambola';
import { GameResult } from '../../models/GameResult';
import { User, type UserDoc } from '../../models/User';
import { familyMembers, names } from '../family/members';
import { GAME_EXPIRES_MS } from './common';
import { CLAIM_DESC, CLAIM_NAME, startTambola, tambolaWord, ticketText } from './tambola';

// Family Tambola: one game for the whole family, with Mehfil as the caller.
//   1. Someone sends "तंबोला" and picks "With family". They are the host.
//   2. Everyone else in the family is invited, and joins with one tap.
//   3. The host taps "Next numbers"; every player gets the same 5 numbers at once, and
//      sees how many are on their own ticket.
//   4. Each prize (Jaldi 5, the three lines, Full House) goes to whoever claims it first,
//      and the others hear who won. Full House (or the last prize) ends the game.
// Game messages go only to players whose WhatsApp window is open (no templates): someone
// playing has just written to us, so this is nearly everyone.

const MAX_PLAYERS = 10;
const NUMBERS_PER_CALL = 5;

type Room = HydratedDocument<InferSchemaType<typeof FamilyTambola.schema>>;

const expired = (room: Room, now = Date.now()) => now - room.createdAt.getTime() >= GAME_EXPIRES_MS;

/** The family's game that has not finished yet, if any. */
async function liveRoom(familyId: Types.ObjectId): Promise<Room | null> {
  return FamilyTambola.findOne({
    familyId,
    status: { $ne: 'over' },
    createdAt: { $gte: new Date(Date.now() - GAME_EXPIRES_MS) },
  }).sort({ createdAt: -1 });
}

/** The game this person is playing in, if it is still on. */
async function myRoom(user: UserDoc): Promise<Room | null> {
  const game = user.activeGame;
  if (game?.game !== 'ftambola' || !game.roomId) return null;
  const room = await FamilyTambola.findById(game.roomId);
  if (!room || room.status === 'over' || expired(room)) return null;
  return String(room.familyId) === String(user.familyId) ? room : null;
}

const ticketOf = (room: Room, waId: string) =>
  room.players.find((p) => p.waId === waId)?.ticket ?? [];
const calledSet = (room: Room) => new Set(room.calls.slice(0, room.called));

function buttons(room: Room, waId: string, language: Language) {
  return [
    ...(room.host === waId ? [{ id: 'ft:next', title: t(language, 'btnNextNumbers') }] : []),
    { id: 'ft:claim', title: t(language, 'btnClaim') },
    { id: 'ft:ticket', title: t(language, 'btnTicket') },
  ];
}

const view = (room: Room, waId: string, language: Language) =>
  ticketText({ ticket: ticketOf(room, waId), calls: room.calls, called: room.called }, language);

const ticketReply = (room: Room, waId: string, language: Language): Reply => ({
  text: view(room, waId, language),
  buttons: buttons(room, waId, language),
});

async function setPlaying(user: UserDoc, room: Room): Promise<void> {
  user.set('activeGame', { game: 'ftambola', roomId: room._id, startedAt: new Date() });
  await user.save();
}

/** Players still in the game (someone who left, or started another game, is not). */
async function activePlayers(room: Room): Promise<UserDoc[]> {
  return User.find({
    waId: { $in: room.players.map((p) => p.waId) },
    'activeGame.roomId': room._id,
  });
}

const hostName = async (room: Room) => (await User.findOne({ waId: room.host }))?.name ?? '';

/** "तंबोला": alone, or with the family (joining their game if one is on). */
export async function tambolaCommand(user: UserDoc, language: Language): Promise<Reply[]> {
  if (!user.familyId) return startTambola(user, language);
  const room = await liveRoom(user.familyId);
  if (room) {
    const mine = await myRoom(user);
    if (mine?.id === room.id) return [ticketReply(room, user.waId, language)];
    return [
      {
        text: t(language, 'ftJoinOrAlone', { host: await hostName(room) }),
        buttons: [
          { id: `ft:join:${room.id}`, title: t(language, 'btnJoin') },
          { id: 'ft:solo', title: t(language, 'btnPlayAlone') },
        ],
      },
    ];
  }
  if ((await familyMembers(user)).length === 0) return startTambola(user, language);
  return [
    {
      text: t(language, 'ftChoose'),
      buttons: [
        { id: 'ft:solo', title: t(language, 'btnPlayAlone') },
        { id: 'ft:new', title: t(language, 'btnPlayFamily') },
      ],
    },
  ];
}

async function createRoom(user: UserDoc, language: Language): Promise<Reply[]> {
  if (!user.familyId) return startTambola(user, language);
  const existing = await liveRoom(user.familyId);
  if (existing) return joinRoom(user, existing.id, language);

  const room: Room = await FamilyTambola.create({
    familyId: user.familyId,
    host: user.waId,
    calls: callOrder(),
    players: [{ waId: user.waId, ticket: makeTicket() }],
  });
  await setPlaying(user, room);

  const host = user.name ?? '';
  const reached: UserDoc[] = [];
  for (const member of await familyMembers(user)) {
    const lang = languageOf(member);
    const result = await notify(
      member,
      [
        {
          text: t(lang, 'ftInvite', { host }),
          buttons: [{ id: `ft:join:${room.id}`, title: t(lang, 'btnJoin') }],
        },
      ],
      { name: 'mehfil_update', summary: t(lang, 'ftInviteSummary', { host }) },
    );
    if (result === 'sent' || result === 'templated') reached.push(member);
  }
  const ticket = view(room, user.waId, language);
  return [
    {
      text: reached.length
        ? t(language, 'ftCreated', { names: names(reached), ticket })
        : t(language, 'ftCreatedNoOne', { ticket }),
      buttons: buttons(room, user.waId, language),
    },
  ];
}

async function joinRoom(user: UserDoc, roomId: string, language: Language): Promise<Reply[]> {
  const room = isValidObjectId(roomId)
    ? await FamilyTambola.findOne({ _id: roomId, familyId: user.familyId })
    : null;
  if (!room || room.status === 'over' || expired(room)) return [{ text: t(language, 'ftEnded') }];

  if (!room.players.some((p) => p.waId === user.waId)) {
    const full = [
      {
        text: t(language, 'ftFull'),
        buttons: [{ id: 'ft:solo', title: t(language, 'btnPlayAlone') }],
      },
    ];
    if (room.players.length >= MAX_PLAYERS) return full;
    const ticket = makeTicket();
    // Atomic, so two people tapping at once cannot both take the last place.
    const added = await FamilyTambola.updateOne(
      {
        _id: room._id,
        'players.waId': { $ne: user.waId },
        [`players.${MAX_PLAYERS - 1}`]: { $exists: false },
      },
      { $push: { players: { waId: user.waId, ticket } } },
    );
    if (added.modifiedCount === 0) return full;
    room.players.push({ waId: user.waId, ticket });

    const host = await User.findOne({ waId: room.host });
    if (host && host.waId !== user.waId) {
      await sendIfOpen(host, [
        {
          text: t(languageOf(host), 'ftPlayerJoined', {
            name: user.name ?? '',
            count: room.players.length,
          }),
          buttons: buttons(room, host.waId, languageOf(host)),
        },
      ]);
    }
  }
  await setPlaying(user, room);
  return [
    {
      text: t(language, 'ftJoined', {
        host: await hostName(room),
        ticket: view(room, user.waId, language),
      }),
      buttons: buttons(room, user.waId, language),
    },
  ];
}

function calledReply(room: Room, waId: string, batch: number[], language: Language): Reply {
  const onTicket = new Set(ticketNumbers(ticketOf(room, waId)));
  const hits = batch.filter((n) => onTicket.has(n)).length;
  return {
    text:
      t(language, 'tambolaCalled', { numbers: batch.join(', ') }) +
      '\n' +
      (hits ? t(language, 'tambolaHits', { count: hits }) : t(language, 'tambolaNoHits')),
    buttons: buttons(room, waId, language),
  };
}

/** The host calls the next numbers, for everyone at once. */
async function callFamilyNumbers(user: UserDoc, room: Room, language: Language): Promise<Reply[]> {
  if (room.host !== user.waId) {
    return [
      {
        text: t(language, 'ftOnlyHost', { host: await hostName(room) }),
        buttons: buttons(room, user.waId, language),
      },
    ];
  }
  if (room.called >= room.calls.length) return endRoom(user, room, language);

  const batch = room.calls.slice(room.called, room.called + NUMBERS_PER_CALL);
  room.called += batch.length;
  await FamilyTambola.updateOne({ _id: room._id }, { called: room.called, status: 'playing' });

  for (const player of await activePlayers(room)) {
    if (player.waId === user.waId) continue;
    await sendIfOpen(player, [calledReply(room, player.waId, batch, languageOf(player))]);
  }
  return [{ ...calledReply(room, user.waId, batch, language), speak: true }];
}

function claimMenu(room: Room, user: UserDoc, language: Language): Reply[] {
  const won = room.winners.map((w) => w.claim);
  const rows = CLAIMS.filter((c) => !won.includes(c)).map((c) => ({
    id: `ft:claim:${c}`,
    title: t(language, CLAIM_NAME[c]),
    description: CLAIM_DESC[c] ? t(language, CLAIM_DESC[c]) : undefined,
  }));
  const host = room.host === user.waId;
  rows.push({
    id: 'ft:stop',
    title: t(language, host ? 'ftEndRow' : 'ftLeaveRow'),
    description: undefined,
  });
  return [
    {
      text: t(language, 'tambolaClaimAsk'),
      list: { button: t(language, 'tambolaClaimButton'), rows },
    },
  ];
}

async function alreadyWon(
  room: Room,
  user: UserDoc,
  claim: Claim,
  winnerWaId: string,
  language: Language,
) {
  const winner = await User.findOne({ waId: winnerWaId });
  return [
    {
      text: t(language, 'ftAlreadyWon', {
        name: winner?.name ?? '',
        claim: t(language, CLAIM_NAME[claim]),
      }),
      buttons: buttons(room, user.waId, language),
    },
  ];
}

async function claimFamilyPrize(
  user: UserDoc,
  room: Room,
  claim: Claim,
  language: Language,
): Promise<Reply[]> {
  const claimName = t(language, CLAIM_NAME[claim]);
  const earlier = room.winners.find((w) => w.claim === claim);
  if (earlier) return alreadyWon(room, user, claim, earlier.waId, language);
  if (!claimIsValid(claim, ticketOf(room, user.waId), calledSet(room))) {
    return [
      {
        text: t(language, 'tambolaClaimTooEarly', { claim: claimName }),
        buttons: buttons(room, user.waId, language),
        speak: true,
      },
    ];
  }
  // Atomic: if two players claim the same prize at once, only the first gets it.
  const won = await FamilyTambola.updateOne(
    { _id: room._id, status: { $ne: 'over' }, 'winners.claim': { $ne: claim } },
    { $push: { winners: { claim, waId: user.waId } } },
  );
  if (won.modifiedCount === 0) {
    const fresh = await FamilyTambola.findById(room._id);
    const first = fresh?.winners.find((w) => w.claim === claim);
    return first
      ? alreadyWon(room, user, claim, first.waId, language)
      : [{ text: t(language, 'ftEnded') }];
  }
  room.winners.push({ claim, waId: user.waId });

  const points = CLAIM_POINTS[claim];
  user.points += points;
  await user.save();
  await GameResult.create({
    waId: user.waId,
    familyId: user.familyId,
    game: 'ftambola',
    itemId: `ftambola:${claim}`,
    correct: true,
    attempts: room.called,
    points,
  });

  for (const player of await activePlayers(room)) {
    if (player.waId === user.waId) continue;
    const lang = languageOf(player);
    await sendIfOpen(player, [
      {
        text: t(lang, 'ftWinner', {
          name: user.name ?? '',
          claim: t(lang, CLAIM_NAME[claim]),
          points,
        }),
        buttons: buttons(room, player.waId, lang),
      },
    ]);
  }

  const ok = t(language, 'tambolaClaimOk', { claim: claimName, points });
  if (claim === 'full' || room.winners.length === CLAIMS.length) {
    return endRoom(user, room, language, ok);
  }
  return [{ text: ok, buttons: buttons(room, user.waId, language), speak: true }];
}

/** Ends the game for everyone, with the list of winners. */
async function endRoom(
  actor: UserDoc,
  room: Room,
  language: Language,
  first?: string,
): Promise<Reply[]> {
  const players = await activePlayers(room);
  await FamilyTambola.updateOne({ _id: room._id }, { status: 'over' });
  await User.updateMany({ 'activeGame.roomId': room._id }, { $unset: { activeGame: 1 } });
  actor.set('activeGame', undefined);
  await actor.save();

  const winnerNames = new Map(
    (await User.find({ waId: { $in: room.winners.map((w) => w.waId) } })).map((u) => [
      u.waId,
      u.name ?? '',
    ]),
  );
  const summary = (lang: Language) => {
    const lines = CLAIMS.flatMap((c) => {
      const w = room.winners.find((x) => x.claim === c);
      return w ? [`🏆 ${t(lang, CLAIM_NAME[c])}: ${winnerNames.get(w.waId) ?? ''}`] : [];
    });
    return `${t(lang, 'ftOver')}\n${lines.length ? lines.join('\n') : t(lang, 'ftNoWinners')}`;
  };
  const again = (lang: Language) => [
    { id: 'cmd:tambola', title: t(lang, 'btnMore') },
    { id: 'cmd:menu', title: t(lang, 'btnMenu') },
  ];

  for (const player of players) {
    if (player.waId === actor.waId) continue;
    const lang = languageOf(player);
    await sendIfOpen(player, [{ text: summary(lang), buttons: again(lang) }]);
  }
  return [
    {
      text: (first ? `${first}\n\n` : '') + summary(language),
      buttons: again(language),
      speak: true,
    },
  ];
}

/** The game is over (or gone): forget it and say so. */
async function gameIsOver(user: UserDoc, language: Language): Promise<Reply[]> {
  user.set('activeGame', undefined);
  await user.save();
  return [{ text: t(language, 'ftEnded') }];
}

/** An "ft:…" button, or null if it is not one. */
export async function familyTambolaButton(
  user: UserDoc,
  buttonId: string,
  language: Language,
): Promise<Reply[] | null> {
  if (!buttonId.startsWith('ft:')) return null;
  if (buttonId === 'ft:solo') return startTambola(user, language);
  if (buttonId === 'ft:new') return createRoom(user, language);
  if (buttonId.startsWith('ft:join:')) {
    return user.familyId ? joinRoom(user, buttonId.slice('ft:join:'.length), language) : null;
  }

  // The rest are moves in a game this person is playing.
  const room = await myRoom(user);
  if (!room) return user.activeGame?.game === 'ftambola' ? gameIsOver(user, language) : null;
  if (buttonId === 'ft:next') return callFamilyNumbers(user, room, language);
  if (buttonId === 'ft:ticket') return [ticketReply(room, user.waId, language)];
  if (buttonId === 'ft:claim') return claimMenu(room, user, language);
  if (buttonId === 'ft:stop') {
    if (room.host === user.waId) return endRoom(user, room, language);
    user.set('activeGame', undefined);
    await user.save();
    return [{ text: t(language, 'ftLeft') }];
  }
  const claim = buttonId.startsWith('ft:claim:') ? buttonId.slice('ft:claim:'.length) : '';
  if ((CLAIMS as readonly string[]).includes(claim)) {
    return claimFamilyPrize(user, room, claim as Claim, language);
  }
  return null;
}

/** Typed or spoken words during family Tambola ("पुढचे नंबर", "जलदी ५"); null for chat. */
export async function familyTambolaWords(
  user: UserDoc,
  text: string,
  language: Language,
): Promise<Reply[] | null> {
  const word = tambolaWord(text);
  if (!word) return null;
  const room = await myRoom(user);
  if (!room) return gameIsOver(user, language);
  if (word.kind === 'next') return callFamilyNumbers(user, room, language);
  if (word.kind === 'ticket') return [ticketReply(room, user.waId, language)];
  return claimFamilyPrize(user, room, word.claim, language);
}
