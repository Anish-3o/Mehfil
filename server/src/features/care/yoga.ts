import type { Reply } from '../../bot/reply';
import { YOGA_ROUTINES } from '../../culture/yoga';
import { t, type Language } from '../../i18n/messages';
import { Exercise } from '../../models/Exercise';
import type { UserDoc } from '../../models/User';
import { istDay } from '../../utils/istDate';

// 5-minute yoga and pranayam (Stage 5): one gentle chair routine a day, in turn
// (culture/yoga.ts), sent as text and read aloud so it can be followed by ear.
// "✅ Done" (yoga:done:<routine>) notes it once a day, for the Family Pulse.

const MINUTES = 5;

export const routineOfDay = (now = Date.now()) =>
  YOGA_ROUTINES[istDay(now).index % YOGA_ROUTINES.length];

/** "योग": today's routine. */
export function yogaCommand(language: Language): Reply[] {
  const routine = routineOfDay();
  const steps = routine.steps.map((step, i) => `${i + 1}. ${step[language]}`).join('\n');
  return [
    {
      text: `${t(language, 'yogaIntro', { title: routine.title[language] })}\n\n${steps}`,
      readAloud: language,
    },
    {
      text: t(language, 'yogaSafety'),
      buttons: [{ id: `yoga:done:${routine.id}`, title: t(language, 'btnYogaDone') }],
    },
  ];
}

/** A "yoga:done:<routine>" button, or null. */
export async function yogaButton(
  user: UserDoc,
  buttonId: string,
  language: Language,
): Promise<Reply[] | null> {
  if (!buttonId.startsWith('yoga:done:')) return null;
  const routine = buttonId.slice('yoga:done:'.length);
  if (!YOGA_ROUTINES.some((r) => r.id === routine)) return null;
  const day = istDay().key;
  if (await Exercise.exists({ waId: user.waId, kind: 'yoga', day })) {
    return [{ text: t(language, 'yogaAlready') }];
  }
  await Exercise.create({
    waId: user.waId,
    familyId: user.familyId,
    kind: 'yoga',
    day,
    minutes: MINUTES,
    routine,
  });
  return [{ text: t(language, 'yogaDone'), speak: true }];
}
