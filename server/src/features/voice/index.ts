import type { Reply } from '../../bot/reply';
import { languageOf, notify, tally, type NotifyResult } from '../../bot/notify';
import { t, type Language, type MessageKey } from '../../i18n/messages';
import { User, type UserDoc } from '../../models/User';
import { istDay } from '../../utils/istDate';
import { medicineStep, readPrescriptionPhoto } from '../care/medicines';
import { finishScamCheck } from '../care/scam';
import { visitStep } from '../care/visits';
import { walkStep } from '../care/wari';
import { finishDedication } from '../radio/listen';
import { answerButtonTapped, askButton, finishAnswer, finishAsk } from './ask';
import { capsuleButton, capsuleStep } from './capsule';
import { clearDraft, draftActive, keepsakeButton, type VoiceInput } from './common';
import { finishHeritage } from './heritage';
import { cookButton, finishCooked, rateButton, recipeStep } from './rasoi';

// One entry point for the voice features (Stage 4), used by the router.

export { draftActive } from './common';

const row = (id: string, title: MessageKey, language: Language) => ({
  id: `cmd:${id}`,
  title: t(language, title),
});

/** "🎙️ आवाज": the voice corner. */
export function voiceMenu(user: UserDoc, language: Language): Reply {
  const rows = [
    row('ovi', 'menuOvi', language),
    row('abhang', 'menuAbhang', language),
    row('katha', 'menuKatha', language),
    row('kavita', 'menuKavita', language),
    row('recipe', 'menuRecipe', language),
    row('ask', user.role === 'elder' ? 'menuAskElder' : 'menuAsk', language),
    row('capsule', 'menuCapsule', language),
    row('treasure', 'menuTreasure', language),
    row('radio', 'menuRadio', language),
    row('farmaish', 'menuFarmaish', language),
  ];
  return { text: t(language, 'voiceMenuBody'), list: { button: t(language, 'menuButton'), rows } };
}

/** A voice feature's button, or null if it is not one. */
export async function voiceButton(
  user: UserDoc,
  buttonId: string,
  language: Language,
): Promise<Reply[] | null> {
  if (buttonId === 'draft:cancel') {
    if (!user.draft) return null;
    await clearDraft(user);
    return [{ text: t(language, 'draftCancelled') }];
  }
  const after = (prefix: string) => buttonId.slice(prefix.length);
  if (buttonId.startsWith('arch:') || buttonId.startsWith('heart:')) {
    return keepsakeButton(user, buttonId, language);
  }
  if (buttonId.startsWith('cook:')) return cookButton(user, after('cook:'), language);
  if (buttonId.startsWith('rate:')) return rateButton(user, buttonId, language);
  if (buttonId.startsWith('ask:')) return askButton(user, after('ask:'), language);
  if (buttonId.startsWith('answer:')) return answerButtonTapped(user, after('answer:'), language);
  if (buttonId.startsWith('cap:')) return capsuleButton(user, buttonId, language);
  return null;
}

/** True when the draft waits for a recording, so a voice note with no words (singing that
 *  speech-to-text could not follow) is still worth keeping. */
export function draftWantsVoice(user: UserDoc): boolean {
  if (!draftActive(user)) return false;
  const { kind, step } = user.draft!;
  return (
    kind === 'heritage' ||
    kind === 'answer' ||
    kind === 'cooked' ||
    kind === 'dedication' ||
    kind === 'visit' ||
    (kind === 'recipe' && step === 'how') ||
    (kind === 'capsule' && step === 'record')
  );
}

// Drafts that take a photo: a dish cooked from a family recipe, a prescription, a screenshot
// of a message to check for a scam.
const PHOTO_DRAFTS = new Set(['cooked', 'prescription', 'scam']);

/** True when the draft waits for a photo. */
export const draftWantsPhoto = (user: UserDoc) =>
  draftActive(user) && PHOTO_DRAFTS.has(user.draft!.kind);

/** The next message for the draft in progress. */
export async function continueDraft(
  user: UserDoc,
  input: VoiceInput,
  language: Language,
): Promise<Reply[]> {
  // Only some drafts take a photo; the rest need words or a recording.
  if (input.photo && !PHOTO_DRAFTS.has(user.draft!.kind)) {
    return [{ text: t(language, 'unsupported') }];
  }
  if (!input.text.trim() && !input.voice && !input.photo)
    return [{ text: t(language, 'didntHear') }];
  switch (user.draft!.kind) {
    case 'heritage':
      return finishHeritage(user, input, language);
    case 'recipe':
      return recipeStep(user, input, language);
    case 'ask':
      return finishAsk(user, input, language);
    case 'answer':
      return finishAnswer(user, input, language);
    case 'capsule':
      return capsuleStep(user, input, language);
    case 'cooked':
      return finishCooked(user, input, language);
    case 'dedication':
      return finishDedication(user, input, language);
    case 'medicine':
      return medicineStep(user, input, language);
    case 'prescription':
      return readPrescriptionPhoto(user, input, language);
    case 'scam':
      return finishScamCheck(user, input, language);
    case 'walk':
      return walkStep(user, input, language);
    case 'visit':
      return visitStep(user, input, language);
  }
}

// The Wednesday nudge, in turn: an Ovi, a story, a recipe, an Abhang.
const PROMPTS: { command: string; text: MessageKey }[] = [
  { command: 'ovi', text: 'voicePromptOvi' },
  { command: 'katha', text: 'voicePromptStory' },
  { command: 'recipe', text: 'voicePromptRecipe' },
  { command: 'abhang', text: 'voicePromptAbhang' },
];
const WEDNESDAY = 3;

/** Part of the morning job: on Wednesdays, invite every elder to share something in their voice. */
export async function runVoicePrompt(now = Date.now()) {
  const day = istDay(now);
  if (day.weekday !== WEDNESDAY) return { elders: 0 };
  const prompt = PROMPTS[Math.floor(day.index / 7) % PROMPTS.length];
  const elders = await User.find({ role: 'elder', step: 'done', voicePromptOn: { $ne: day.key } });
  const results: NotifyResult[] = [];
  for (const elder of elders) {
    const lang = languageOf(elder);
    const text = t(lang, prompt.text);
    results.push(
      await notify(
        elder,
        [
          {
            text,
            buttons: [
              { id: `cmd:${prompt.command}`, title: t(lang, 'btnRecordNow') },
              { id: 'cmd:treasure', title: t(lang, 'btnTreasure') },
            ],
            speak: true,
          },
        ],
        { name: 'mehfil_update', summary: text },
      ),
    );
    elder.voicePromptOn = day.key;
    await elder.save();
  }
  return { elders: elders.length, ...tally(results) };
}
