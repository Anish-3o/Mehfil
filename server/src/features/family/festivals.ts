import { languageOf, notify, sendIfOpen, tally, type NotifyResult } from '../../bot/notify';
import type { Reply } from '../../bot/reply';
import { festivalOn, type Festival } from '../../culture/festivals';
import type { Language } from '../../i18n/messages';
import { User } from '../../models/User';
import { istDay } from '../../utils/istDate';

// Festivals (Stage 6): on Sankranti, Gudi Padwa, Ashadhi Ekadashi, Ganeshotsav and Diwali
// (dates in culture/festivals.ts), everyone gets a greeting with something to do together:
// an ukhana, a recipe for the family treasure, an Abhang, the Virtual Wari, a wish to send.
// Like the riddle of the day, elders get it even outside the 24-hour window (as a
// template); family members only inside it.

export function festivalReply(festival: Festival, language: Language): Reply {
  return {
    text: festival.greeting[language],
    buttons: festival.activities.map((act) => ({
      id: `cmd:${act.command}`,
      title: act.label[language],
    })),
    speak: true,
  };
}

/** Part of the morning job: today's festival greeting, once per person. */
export async function runFestivals(now = Date.now()) {
  const day = istDay(now).key;
  const festival = festivalOn(day);
  if (!festival) return { festival: null };

  const people = await User.find({ step: 'done', festivalOn: { $ne: day } });
  const results: NotifyResult[] = [];
  for (const person of people) {
    const language = languageOf(person);
    const message = festivalReply(festival, language);
    results.push(
      person.role === 'elder'
        ? await notify(person, [message], { name: 'mehfil_update', summary: message.text })
        : (await sendIfOpen(person, [message]))
          ? 'sent'
          : 'skipped',
    );
    person.festivalOn = day;
    await person.save();
  }
  return { festival: festival.id, people: people.length, ...tally(results) };
}
