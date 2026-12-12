import type { Reply } from '../../bot/reply';
import { languageOf, notify, tally, type NotifyResult } from '../../bot/notify';
import { isBirthdayOn, parseBirthday, type Birthday } from '../../domain/birthday';
import { t, type Language } from '../../i18n/messages';
import { User, type UserDoc } from '../../models/User';
import { istDay, istDayAfter } from '../../utils/istDate';
import { familyMembers } from './members';

// Birthdays. Anyone can save their own ("वाढदिवस" or More → My birthday); family members
// can also save an elder's, since many elders will not type it themselves.
//   the day before: elders hear that a grandchild's birthday is tomorrow, so they can be
//                   the first to wish
//   on the day:     Mehfil wishes the person, and the rest of the family gets a
//                   "Send a wish" button

const ASK_MS = 10 * 60 * 1000; // the date must come within 10 minutes
const MAX_TRIES = 2;

const MONTH_NAMES: Record<Language, string[]> = {
  mr: [
    'जानेवारी',
    'फेब्रुवारी',
    'मार्च',
    'एप्रिल',
    'मे',
    'जून',
    'जुलै',
    'ऑगस्ट',
    'सप्टेंबर',
    'ऑक्टोबर',
    'नोव्हेंबर',
    'डिसेंबर',
  ],
  hi: [
    'जनवरी',
    'फ़रवरी',
    'मार्च',
    'अप्रैल',
    'मई',
    'जून',
    'जुलाई',
    'अगस्त',
    'सितंबर',
    'अक्टूबर',
    'नवंबर',
    'दिसंबर',
  ],
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
};

/** "15 ऑगस्ट" */
export const formatBirthday = (b: Birthday, language: Language) =>
  `${b.day} ${MONTH_NAMES[language][b.month - 1]}`;

/** "15 ऑगस्ट 2031", from an IST day key ("2031-08-15"). */
export function formatDayKey(key: string, language: Language): string {
  const [year, month, day] = key.split('-').map(Number);
  return `${formatBirthday({ day, month }, language)} ${year}`;
}

// WhatsApp button titles: at most 20 characters.
const buttonTitle = (text: string) => (text.length > 20 ? `${text.slice(0, 19)}…` : text);

export function birthdayActive(user: UserDoc, now = Date.now()): boolean {
  return Boolean(
    user.pendingBirthday?.for &&
    user.pendingBirthday.until &&
    user.pendingBirthday.until.getTime() > now,
  );
}

async function askBirthday(user: UserDoc, person: UserDoc, language: Language): Promise<Reply[]> {
  user.set('pendingBirthday', { for: person.waId, until: new Date(Date.now() + ASK_MS), tries: 0 });
  await user.save();
  const self = person.waId === user.waId;
  return [
    {
      text: self
        ? t(language, 'birthdayAsk')
        : t(language, 'birthdayAskFor', { name: person.name ?? '' }),
      buttons: [{ id: 'bday:cancel', title: t(language, 'btnCancel') }],
      speak: true,
    },
  ];
}

/** "वाढदिवस": elders save their own; family members choose themselves or an elder. */
export async function birthdayCommand(user: UserDoc, language: Language): Promise<Reply[]> {
  const elders = user.role === 'family' ? await familyMembers(user, 'elder') : [];
  if (elders.length === 0) return askBirthday(user, user, language);
  return [
    {
      text: t(language, 'birthdayWhose'),
      buttons: [
        { id: `bday:${user.waId}`, title: t(language, 'btnMine') },
        // At most 3 buttons: the person, and up to two elders.
        ...elders
          .slice(0, 2)
          .map((e) => ({ id: `bday:${e.waId}`, title: buttonTitle(e.name ?? '') })),
      ],
    },
  ];
}

/** A "bday:<waId>" or "bday:cancel" button. */
export async function birthdayButton(
  user: UserDoc,
  buttonId: string,
  language: Language,
): Promise<Reply[] | null> {
  if (!buttonId.startsWith('bday:')) return null;
  const target = buttonId.slice('bday:'.length);
  if (target === 'cancel') {
    user.set('pendingBirthday', undefined);
    await user.save();
    return [{ text: t(language, 'birthdayCancelled') }];
  }
  if (target === user.waId) return askBirthday(user, user, language);
  // Someone else's: only an elder in the same family.
  if (!user.familyId) return null;
  const elder = await User.findOne({
    waId: target,
    familyId: user.familyId,
    role: 'elder',
    step: 'done',
  });
  return elder ? askBirthday(user, elder, language) : null;
}

/**
 * The reply after "When is your birthday?". Null when it is not a date for the second time:
 * then it was probably just chat, and goes on to the chat.
 */
export async function answerBirthday(
  user: UserDoc,
  text: string,
  language: Language,
): Promise<Reply[] | null> {
  const pending = user.pendingBirthday!;
  const birthday = parseBirthday(text);
  if (!birthday) {
    const tries = (pending.tries ?? 0) + 1;
    if (tries >= MAX_TRIES) {
      user.set('pendingBirthday', undefined);
      await user.save();
      return null;
    }
    user.set('pendingBirthday.tries', tries);
    await user.save();
    return [
      {
        text: t(language, 'birthdayTryAgain'),
        buttons: [{ id: 'bday:cancel', title: t(language, 'btnCancel') }],
        speak: true,
      },
    ];
  }

  const forWaId = pending.for!;
  user.set('pendingBirthday', undefined);
  const date = formatBirthday(birthday, language);
  if (forWaId === user.waId) {
    user.set('birthday', birthday);
    user.set('birthdayNoticeOn', undefined);
    await user.save();
    return [{ text: t(language, 'birthdaySaved', { date }), speak: true }];
  }
  await user.save();
  const elder = await User.findOneAndUpdate(
    { waId: forWaId, familyId: user.familyId },
    { $set: { birthday }, $unset: { birthdayNoticeOn: 1 } },
  );
  if (!elder) return [{ text: t(language, 'birthdayCancelled') }];
  return [{ text: t(language, 'birthdaySavedFor', { name: elder.name ?? '', date }) }];
}

/** Today: wish the person, and give the rest of the family a "Send a wish" button. */
async function birthdayToday(person: UserDoc): Promise<NotifyResult[]> {
  const name = person.name ?? '';
  const lang = languageOf(person);
  const results = [
    await notify(person, [{ text: t(lang, 'birthdayWish', { name }), speak: true }], {
      name: 'mehfil_update',
      summary: t(lang, 'birthdayWish', { name }),
    }),
  ];
  for (const member of await familyMembers(person)) {
    const ml = languageOf(member);
    const text = t(ml, 'birthdayToday', { name });
    results.push(
      await notify(
        member,
        [{ text, buttons: [{ id: `relay:${person.waId}`, title: t(ml, 'btnWish') }] }],
        { name: 'mehfil_update', summary: text },
      ),
    );
  }
  return results;
}

/** The day before a family member's birthday: tell the elders, so they can wish first. */
async function birthdayTomorrow(person: UserDoc): Promise<NotifyResult[]> {
  const results: NotifyResult[] = [];
  for (const elder of await familyMembers(person, 'elder')) {
    const text = t(languageOf(elder), 'birthdayTomorrow', { name: person.name ?? '' });
    results.push(
      await notify(elder, [{ text, speak: true }], { name: 'mehfil_update', summary: text }),
    );
  }
  return results;
}

/** Part of the morning job: today's birthdays, and tomorrow's for the elders. */
export async function runBirthdays(now = Date.now()) {
  const today = istDay(now);
  const tomorrow = istDayAfter(now, 1);
  const people = await User.find({
    step: 'done',
    'birthday.month': { $in: [...new Set([today.month, tomorrow.month])] },
    birthdayNoticeOn: { $ne: today.key },
  });

  let todayCount = 0;
  let tomorrowCount = 0;
  const results: NotifyResult[] = [];
  for (const person of people) {
    const birthday = person.birthday as Birthday;
    if (isBirthdayOn(birthday, today)) {
      todayCount++;
      results.push(...(await birthdayToday(person)));
    } else if (isBirthdayOn(birthday, tomorrow) && person.role === 'family') {
      tomorrowCount++;
      results.push(...(await birthdayTomorrow(person)));
    } else {
      continue;
    }
    person.birthdayNoticeOn = today.key;
    await person.save();
  }
  return { today: todayCount, tomorrow: tomorrowCount, ...tally(results) };
}
