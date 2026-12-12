import { languageOf, notify, sendIfOpen, tally, type NotifyResult } from '../../bot/notify';
import { CONTENT, type GameItem } from '../../culture/content';
import { t, type Language } from '../../i18n/messages';
import { User } from '../../models/User';
import { istDay, type IstDay } from '../../utils/istDate';
import { hasActiveGame } from './index';
import { quizQuestion, setQuizItem } from './quiz';

// The riddle of the day: every morning, everyone gets the same riddle (one per language),
// so the family can race to solve it and compare on the points board. The next message
// is taken as the answer, as in a riddle asked for from the menu.
//
// Elders get it even outside WhatsApp's 24-hour window (as a template), because a morning
// riddle is often what starts their day on Mehfil. Family members get it only when the
// window is open, so Mehfil does not pay for a template to every grandchild every day.

/** Today's riddle in one language: the same for everyone, all day. */
export function riddleOfTheDay(language: Language, day: IstDay): GameItem {
  const riddles = CONTENT[language].kodi;
  return riddles[day.index % riddles.length];
}

/** Part of the morning job. */
export async function runDailyRiddle(now = Date.now()) {
  const day = istDay(now);
  const people = await User.find({ step: 'done', dailyRiddleOn: { $ne: day.key } });

  let busy = 0;
  const results: NotifyResult[] = [];
  for (const person of people) {
    person.dailyRiddleOn = day.key;
    // Someone in the middle of a game keeps playing it; no riddle today.
    if (hasActiveGame(person)) {
      busy++;
      await person.save();
      continue;
    }
    const language = languageOf(person);
    const item = riddleOfTheDay(language, day);
    const message = quizQuestion(t(language, 'dailyRiddle', { question: item.question }), language);

    let result: NotifyResult;
    if (person.role === 'elder') {
      result = await notify(person, [message], { name: 'mehfil_update', summary: item.question });
    } else {
      result = (await sendIfOpen(person, [message])) ? 'sent' : 'skipped';
    }
    results.push(result);
    if (result === 'sent' || result === 'templated') await setQuizItem(person, 'kodi', item);
    else await person.save();
  }
  return { people: people.length, busy, ...tally(results) };
}
