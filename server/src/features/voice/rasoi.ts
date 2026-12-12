import { isValidObjectId } from 'mongoose';
import type { Reply } from '../../bot/reply';
import { languageOf, notify } from '../../bot/notify';
import { t, type Language } from '../../i18n/messages';
import { Keepsake } from '../../models/Keepsake';
import { User, type UserDoc } from '../../models/User';
import {
  cancelButton,
  clearDraft,
  saveRecording,
  setDraft,
  shareKeepsake,
  type VoiceInput,
} from './common';

// Aajichi Rasoi: the elder names a dish and tells how to make it (a voice note is best). The
// family gets it with a "👩‍🍳 I cooked it!" button. Whoever cooks it sends a photo (or a few
// words), which goes to the elder with 1–3 star buttons, and the cook hears the rating.

const stars = (n: number) => '⭐'.repeat(n);

export async function startRecipe(user: UserDoc, language: Language): Promise<Reply[]> {
  await setDraft(user, { kind: 'recipe', step: 'dish' });
  return [{ text: t(language, 'recipeAskDish'), buttons: [cancelButton(language)], speak: true }];
}

/** The dish's name, then how to make it. */
export async function recipeStep(
  user: UserDoc,
  input: VoiceInput,
  language: Language,
): Promise<Reply[]> {
  const draft = user.draft!;
  if (draft.step === 'dish') {
    const dish = input.text.trim().slice(0, 60);
    if (!dish) return [{ text: t(language, 'recipeAskDish'), buttons: [cancelButton(language)] }];
    await setDraft(user, { kind: 'recipe', step: 'how', title: dish });
    return [
      {
        text: t(language, 'recipeAskHow', { dish }),
        buttons: [cancelButton(language)],
        speak: true,
      },
    ];
  }

  const dish = draft.title ?? '';
  await clearDraft(user);
  const keepsake = await Keepsake.create({
    waId: user.waId,
    familyId: user.familyId,
    kind: 'recipe',
    title: dish,
    text: input.text.slice(0, 4000),
    recordingId: await saveRecording(user.waId, input.voice),
  });
  const shared = await shareKeepsake(user, keepsake, (lang) => [
    { id: `cook:${keepsake.id}`, title: t(lang, 'btnCooked') },
  ]);
  return [{ text: t(language, shared ? 'recipeShared' : 'recipeSaved', { dish }), speak: true }];
}

/** "cook:<id>": someone cooked the dish; their next message (a photo) goes to the elder. */
export async function cookButton(
  user: UserDoc,
  keepsakeId: string,
  language: Language,
): Promise<Reply[] | null> {
  if (!isValidObjectId(keepsakeId) || !user.familyId) return null;
  const recipe = await Keepsake.findOne({
    _id: keepsakeId,
    familyId: user.familyId,
    kind: 'recipe',
  });
  if (!recipe) return null;
  if (recipe.waId === user.waId) return [{ text: t(language, 'cookOwn') }];
  const author = await User.findOne({ waId: recipe.waId });
  await setDraft(user, { kind: 'cooked', keepsakeId });
  return [
    {
      text: t(language, 'cookAskPhoto', { dish: recipe.title, name: author?.name ?? '' }),
      buttons: [cancelButton(language)],
    },
  ];
}

/** The photo (or words, or voice note) about the cooked dish, passed on to the elder. */
export async function finishCooked(
  user: UserDoc,
  input: VoiceInput,
  language: Language,
): Promise<Reply[]> {
  const keepsakeId = user.draft!.keepsakeId!;
  await clearDraft(user);
  const recipe = await Keepsake.findOneAndUpdate(
    { _id: keepsakeId, familyId: user.familyId },
    { $push: { cooks: { waId: user.waId, at: new Date() } } },
    { new: true },
  );
  const author = recipe && (await User.findOne({ waId: recipe.waId, step: 'done' }));
  if (!recipe || !author) return [{ text: t(language, 'relayNoOne') }];

  const lang = languageOf(author);
  const name = user.name ?? '';
  const result = await notify(
    author,
    [
      {
        text: t(lang, 'cookedReport', { name, dish: recipe.title, text: input.text }).trim(),
        image: input.photo,
        audio: input.voice,
        buttons: [3, 2, 1].map((n) => ({
          id: `rate:${recipe.id}:${user.waId}:${n}`,
          title: stars(n),
        })),
      },
    ],
    { name: 'mehfil_update', summary: t(lang, 'cookedSummary', { name, dish: recipe.title }) },
  );
  const reached = result === 'sent' || result === 'templated';
  return [
    {
      text: t(language, reached ? 'cookSent' : 'relayMissed', {
        name: author.name ?? '',
        names: author.name ?? '',
      }),
      speak: true,
    },
  ];
}

/** "rate:<recipeId>:<cookWaId>:<stars>": the elder rates the dish. */
export async function rateButton(
  user: UserDoc,
  buttonId: string,
  language: Language,
): Promise<Reply[] | null> {
  const match = /^rate:([0-9a-f]{24}):(\d{10,15}):([123])$/.exec(buttonId);
  if (!match) return null;
  const [, recipeId, cookWaId, given] = match;
  const updated = await Keepsake.findOneAndUpdate(
    { _id: recipeId, waId: user.waId, 'cooks.waId': cookWaId },
    { $set: { 'cooks.$.stars': Number(given) } },
  );
  if (!updated) return null;
  const cook = await User.findOne({ waId: cookWaId, familyId: user.familyId });
  if (cook) {
    const text = t(languageOf(cook), 'cookRated', {
      name: user.name ?? '',
      dish: updated.title,
      stars: stars(Number(given)),
    });
    await notify(
      cook,
      [{ text, buttons: [{ id: `relay:${user.waId}`, title: t(languageOf(cook), 'btnReplyTo') }] }],
      {
        name: 'mehfil_update',
        summary: text,
      },
    );
  }
  return [{ text: t(language, 'rateThanks', { name: cook?.name ?? '' }), speak: true }];
}
