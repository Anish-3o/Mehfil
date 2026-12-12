import { isValidObjectId } from 'mongoose';
import type { Reply } from '../../bot/reply';
import { sendIfOpen, tally, type NotifyResult } from '../../bot/notify';
import { env } from '../../config/env';
import { t, type Language } from '../../i18n/messages';
import { Feedback, RATINGS, type Rating } from '../../models/Feedback';
import { User, type UserDoc } from '../../models/User';

// Pilot feedback. After 1 week and after 3 weeks on Mehfil, each person is asked "How do you
// like Mehfil?" with three buttons (😍 🙂 🙁); "feedback" asks any time. After the tap, the
// next message (typed or a voice note) is saved as a comment. The pilot team hears each
// one straight away (if their WhatsApp window is open) and sees them in the report.

const COMMENT_MS = 10 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
// The latest due ask wins: someone first asked on day 22 gets only the week-3 ask.
const ASKS = [
  { key: 'week3', days: 21 },
  { key: 'week1', days: 7 },
] as const;

const RATING_ICON: Record<Rating, string> = { love: '😍', ok: '🙂', dislike: '🙁' };

export function feedbackQuestion(language: Language): Reply {
  return {
    text: t(language, 'feedbackAsk'),
    buttons: [
      { id: 'fb:love', title: t(language, 'btnLove') },
      { id: 'fb:ok', title: t(language, 'btnOk') },
      { id: 'fb:dislike', title: t(language, 'btnDislike') },
    ],
    speak: true,
  };
}

/** Tells the pilot team about a rating or comment, when their window is open. */
async function tellAdmins(user: UserDoc, rating: Rating, comment?: string): Promise<void> {
  if (env.ADMIN_NUMBERS.length === 0) return;
  const text =
    `📝 Feedback from ${user.name ?? user.waId} (${user.role ?? '?'}): ${RATING_ICON[rating]}` +
    (comment ? `\n"${comment}"` : '');
  const admins = await User.find({ waId: { $in: env.ADMIN_NUMBERS, $ne: user.waId } });
  for (const admin of admins) await sendIfOpen(admin, [{ text }]);
}

export function feedbackActive(user: UserDoc, now = Date.now()): boolean {
  const pending = user.pendingFeedback;
  return Boolean(pending?.id && pending.until && pending.until.getTime() > now);
}

/** A "fb:<rating>" or "fb:skip" button. */
export async function feedbackButton(
  user: UserDoc,
  buttonId: string,
  language: Language,
): Promise<Reply[] | null> {
  if (!buttonId.startsWith('fb:')) return null;
  const choice = buttonId.slice('fb:'.length);
  if (choice === 'skip') {
    user.set('pendingFeedback', undefined);
    await user.save();
    return [{ text: t(language, 'feedbackDone') }];
  }
  if (!(RATINGS as readonly string[]).includes(choice)) return null;
  const rating = choice as Rating;

  const saved = await Feedback.create({ waId: user.waId, role: user.role, rating });
  user.set('pendingFeedback', { id: saved.id, until: new Date(Date.now() + COMMENT_MS) });
  await user.save();
  await tellAdmins(user, rating);
  return [
    {
      text: t(language, rating === 'dislike' ? 'feedbackSorry' : 'feedbackThanks'),
      buttons: [{ id: 'fb:skip', title: t(language, 'btnNoThanks') }],
      speak: true,
    },
  ];
}

/** The message after a rating: saved as its comment. */
export async function saveFeedbackComment(
  user: UserDoc,
  text: string,
  language: Language,
): Promise<Reply[]> {
  const id = user.pendingFeedback!.id!;
  user.set('pendingFeedback', undefined);
  await user.save();
  const feedback = isValidObjectId(id)
    ? await Feedback.findOneAndUpdate(
        { _id: id, waId: user.waId },
        { comment: text.slice(0, 2000) },
        { new: true },
      )
    : null;
  if (feedback) await tellAdmins(user, feedback.rating as Rating, feedback.comment ?? undefined);
  return [{ text: t(language, 'feedbackDone'), speak: true }];
}

/** Part of the morning job: ask people who reached 1 or 3 weeks on Mehfil. */
export async function runFeedbackAsks(now = Date.now()) {
  const people = await User.find({
    step: 'done',
    consentAt: { $lte: new Date(now - ASKS[ASKS.length - 1].days * DAY_MS) },
  });
  let due = 0;
  const results: NotifyResult[] = [];
  for (const person of people) {
    const joined = person.consentAt!.getTime();
    const ask = ASKS.find(
      (a) => now - joined >= a.days * DAY_MS && !person.feedbackAsked.includes(a.key),
    );
    if (!ask) continue;
    // Never go back to an earlier ask once a later one was sent.
    if (ask.key === 'week1' && person.feedbackAsked.includes('week3')) continue;
    due++;
    const language = (person.language as Language | undefined) ?? env.DEFAULT_LANGUAGE;
    // Only inside the 24-hour window: a feedback question is not worth a paid template.
    // Someone outside it is asked on a later morning.
    const sent = await sendIfOpen(person, [feedbackQuestion(language)]);
    results.push(sent ? 'sent' : 'skipped');
    if (!sent) continue;
    const covered = ASKS.filter((a) => now - joined >= a.days * DAY_MS).map((a) => a.key);
    person.feedbackAsked = [...new Set([...person.feedbackAsked, ...covered])];
    await person.save();
  }
  return { due, ...tally(results) };
}
