import type { Reply } from '../../bot/reply';
import { languageOf, notify, tally, type NotifyResult } from '../../bot/notify';
import { findQuestion, QUESTIONS, type FamilyQuestion } from '../../culture/questions';
import { normalize } from '../../domain/matching';
import { t, type Language } from '../../i18n/messages';
import { Story } from '../../models/Story';
import { User, type UserDoc } from '../../models/User';
import { familyMembers, names } from './members';

// The family question of the week. Every Sunday each elder gets one question about their
// life. Their answer (typed, or better, a voice note) is shared with the whole family,
// who can reply to it. Elders can also ask for a question any time ("प्रश्न").

// An elder may answer a few days later (after a template reminder opens the chat).
const ANSWER_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;

export function hasPendingQuestion(user: UserDoc, now = Date.now()): boolean {
  const pending = user.pendingQuestion;
  return Boolean(
    pending?.id &&
    pending.askedAt &&
    now - pending.askedAt.getTime() < ANSWER_WINDOW_MS &&
    findQuestion(pending.id),
  );
}

/** A real answer, not just "ok": a voice note, or at least three words. */
export function looksLikeAnswer(text: string, viaVoice: boolean): boolean {
  return viaVoice || normalize(text).split(' ').filter(Boolean).length >= 3;
}

/** The next question this elder has not had yet (all asked: start again). */
function nextQuestion(elder: UserDoc): FamilyQuestion {
  const fresh = QUESTIONS.find((q) => !elder.askedQuestions.includes(q.id));
  if (fresh) return fresh;
  elder.askedQuestions = [];
  return QUESTIONS[0];
}

async function askQuestion(elder: UserDoc, now = Date.now()): Promise<FamilyQuestion> {
  const question = nextQuestion(elder);
  elder.set('pendingQuestion', { id: question.id, askedAt: new Date(now) });
  elder.askedQuestions = [...elder.askedQuestions, question.id];
  await elder.save();
  return question;
}

const questionReply = (question: FamilyQuestion, language: Language): Reply => ({
  text: t(language, 'questionAsk', { question: question.text[language] }),
  speak: true,
});

/** "प्रश्न" from the menu: elders get a question now; family members hear how it works. */
export async function questionCommand(user: UserDoc, language: Language): Promise<Reply[]> {
  if (user.role !== 'elder') {
    const elders = await familyMembers(user, 'elder');
    return [{ text: t(language, 'questionForFamily', { elders: names(elders) }) }];
  }
  return [questionReply(await askQuestion(user), language)];
}

/** The Sunday job: a new question for every elder. */
export async function runWeeklyQuestion(now = Date.now()) {
  const elders = await User.find({ role: 'elder', step: 'done' });
  const results: NotifyResult[] = [];
  for (const elder of elders) {
    const question = await askQuestion(elder, now);
    const language = languageOf(elder);
    results.push(
      await notify(elder, [questionReply(question, language)], {
        name: 'mehfil_update',
        summary: question.text[language],
      }),
    );
  }
  return { elders: elders.length, ...tally(results) };
}

/** Saves the elder's answer and shares it with the family. */
export async function answerQuestion(
  elder: UserDoc,
  answer: { text: string; voice?: { data: Buffer; mimeType: string } },
  language: Language,
): Promise<Reply[]> {
  const question = findQuestion(elder.pendingQuestion!.id!)!;
  await Story.create({
    waId: elder.waId,
    familyId: elder.familyId,
    questionId: question.id,
    answer: answer.text.slice(0, 4000),
    viaVoice: Boolean(answer.voice),
  });
  elder.set('pendingQuestion', undefined);
  await elder.save();

  const family = await familyMembers(elder);
  for (const member of family) {
    const lang = languageOf(member);
    await notify(
      member,
      [
        {
          text: t(lang, 'storyShared', {
            elder: elder.name ?? '',
            question: question.text[lang],
            answer: answer.text,
          }),
          buttons: [{ id: `relay:${elder.waId}`, title: t(lang, 'btnReplyTo') }],
          audio: answer.voice,
        },
      ],
      { name: 'mehfil_update', summary: t(lang, 'storySummary', { elder: elder.name ?? '' }) },
    );
  }
  return [{ text: t(language, family.length ? 'answerThanks' : 'answerThanksAlone'), speak: true }];
}
