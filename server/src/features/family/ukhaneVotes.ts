import { isValidObjectId, type Types } from 'mongoose';
import type { Reply } from '../../bot/reply';
import { languageOf, notify, sendIfOpen, tally, type NotifyResult } from '../../bot/notify';
import { t, type Language } from '../../i18n/messages';
import { Ukhana } from '../../models/Ukhana';
import { User, type UserDoc } from '../../models/User';
import { familyMembers } from './members';

// Ukhane family votes. A real ukhana from the game is shared with the family (with the
// recording, when it was spoken), and each family member gives it 1–3 stars. Each star is a
// point for the person who said it. On Sunday the family hears the best ukhana of the week.

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const stars = (n: number) => '⭐'.repeat(n);

/** Shares an ukhana with the family for votes. False when there is nobody to share with. */
export async function shareUkhana(
  user: UserDoc,
  ukhana: { text: string; score: number; voice?: { data: Buffer; mimeType: string } },
): Promise<boolean> {
  const family = await familyMembers(user);
  if (family.length === 0) return false;
  const saved = await Ukhana.create({
    waId: user.waId,
    familyId: user.familyId,
    text: ukhana.text.slice(0, 1000),
    score: ukhana.score,
  });

  const name = user.name ?? '';
  for (const member of family) {
    const lang = languageOf(member);
    await notify(
      member,
      [
        {
          text: t(lang, 'ukhanaForVote', { name, text: ukhana.text }),
          buttons: [3, 2, 1].map((n) => ({ id: `vote:${saved.id}:${n}`, title: stars(n) })),
          audio: ukhana.voice,
        },
      ],
      {
        name: 'mehfil_update',
        summary: t(lang, 'ukhanaForVoteSummary', { name, text: ukhana.text }),
      },
    );
  }
  return true;
}

/** A "vote:<ukhanaId>:<stars>" button. Voting again changes the vote. */
export async function voteButton(
  user: UserDoc,
  buttonId: string,
  language: Language,
): Promise<Reply[] | null> {
  const match = /^vote:([0-9a-f]{24}):([123])$/.exec(buttonId);
  if (!match || !isValidObjectId(match[1]) || !user.familyId) return null;
  const given = Number(match[2]);

  const ukhana = await Ukhana.findOne({ _id: match[1], familyId: user.familyId });
  if (!ukhana) return null;
  if (ukhana.waId === user.waId) return [{ text: t(language, 'voteOwn') }];

  const before = ukhana.votes.find((v) => v.waId === user.waId)?.stars ?? 0;
  await Ukhana.updateOne({ _id: ukhana._id }, { $pull: { votes: { waId: user.waId } } });
  await Ukhana.updateOne(
    { _id: ukhana._id },
    { $push: { votes: { waId: user.waId, stars: given, at: new Date() } } },
  );
  const author = await User.findOneAndUpdate(
    { waId: ukhana.waId },
    { $inc: { points: given - before } },
    { new: true },
  );

  // A new vote is good news for the author; a changed vote is not worth a message.
  if (author && before === 0) {
    await sendIfOpen(author, [
      {
        text: t(languageOf(author), 'voteReceived', { name: user.name ?? '', stars: stars(given) }),
      },
    ]);
  }
  return [{ text: t(language, 'voteThanks', { name: author?.name ?? '', stars: stars(given) }) }];
}

/** Stars each person got from votes since `since`, for the points board. */
export async function voteStars(
  familyId: Types.ObjectId,
  since: Date,
): Promise<Map<string, number>> {
  const rows = await Ukhana.aggregate<{ _id: string; stars: number }>([
    { $match: { familyId, 'votes.at': { $gte: since } } },
    { $unwind: '$votes' },
    { $match: { 'votes.at': { $gte: since } } },
    { $group: { _id: '$waId', stars: { $sum: '$votes.stars' } } },
  ]);
  return new Map(rows.map((r) => [r._id, r.stars]));
}

/** Part of the Sunday job: the ukhana with the most stars this week, in every family. */
export async function runUkhaneAward(now = Date.now()) {
  const recent = await Ukhana.find({
    createdAt: { $gte: new Date(now - WEEK_MS) },
    awardedAt: { $exists: false },
  });
  const byFamily = new Map<string, typeof recent>();
  for (const u of recent) {
    const key = String(u.familyId);
    byFamily.set(key, [...(byFamily.get(key) ?? []), u]);
  }

  let families = 0;
  const results: NotifyResult[] = [];
  for (const entries of byFamily.values()) {
    const total = (u: (typeof entries)[number]) => u.votes.reduce((sum, v) => sum + v.stars, 0);
    // Most stars; on a tie, the better score from the game, then the earlier one.
    const best = [...entries].sort(
      (a, b) =>
        total(b) - total(a) || b.score - a.score || a.createdAt.getTime() - b.createdAt.getTime(),
    )[0];
    await Ukhana.updateMany(
      { _id: { $in: entries.map((u) => u._id) } },
      { awardedAt: new Date(now) },
    );
    if (total(best) === 0) continue; // nobody voted: no winner this week

    const winner = await User.findOne({ waId: best.waId });
    if (!winner) continue;
    families++;
    const everyone = [winner, ...(await familyMembers(winner))];
    for (const person of everyone) {
      const lang = languageOf(person);
      const params = { name: winner.name ?? '', text: best.text, stars: total(best) };
      results.push(
        await notify(person, [{ text: t(lang, 'ukhanaWinner', params), speak: true }], {
          name: 'mehfil_update',
          summary: t(lang, 'ukhanaWinnerSummary', params),
        }),
      );
    }
  }
  return { families, ...tally(results) };
}
