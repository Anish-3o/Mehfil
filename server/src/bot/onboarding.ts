import { normalize } from '../domain/matching';
import { WELCOME_ALL, t, type Language } from '../i18n/messages';
import type { UserDoc } from '../models/User';
import { addElder, botLink, ensureFamily, joinFamily } from './family';
import { languageReply, menuReply } from './menu';
import type { Reply } from './reply';

// The setup conversation, one step at a time (see STEPS in models/User.ts):
//   language → consent → name → role → done                       (an elder)
//   language → consent → name → role → elder_name → elder_phone   (a family member)
//   invited → consent → done        (an elder added by family: name and language are known)
//   "JOIN <code>" as the first message → language → consent → name → done (a sibling)

export interface Input {
  text?: string;
  buttonId?: string;
  /** The recording, when the message was a voice note (passed on in family messages). */
  voice?: { data: Buffer; mimeType: string };
  /** A photo (taken only when a draft wants one: a cooked dish, a prescription, a screenshot). */
  photo?: { data: Buffer; mimeType: string };
  /** Forwarded from another chat. */
  forwarded?: boolean;
}

const LANGUAGE_WORDS: Record<string, Language> = {
  मराठी: 'mr',
  marathi: 'mr',
  हिंदी: 'hi',
  हिन्दी: 'hi',
  hindi: 'hi',
  english: 'en',
  इंग्रजी: 'en',
  अंग्रेजी: 'en',
};
const YES = [
  'हो',
  'हो चालेल',
  'चालेल',
  'होय',
  'हाँ',
  'हां',
  'हाँ ठीक है',
  'ठीक है',
  'yes',
  'yes okay',
  'ok',
  'okay',
  'haan',
];
const NO = ['नको', 'नाही', 'नहीं', 'no'];
const FOR_ME = ['माझ्यासाठी', 'मेरे लिए', 'for me', 'me'];
const FOR_PARENT = ['आई बाबांसाठी', 'माता पिता के लिए', 'for my parent', 'parent'];

const has = (words: string[], text?: string) =>
  Boolean(text) && words.map(normalize).includes(normalize(text!));

export function chosenLanguage(input: Input): Language | null {
  if (input.buttonId?.startsWith('lang:')) {
    const lang = input.buttonId.slice(5);
    if (lang === 'mr' || lang === 'hi' || lang === 'en') return lang;
  }
  return input.text ? (LANGUAGE_WORDS[normalize(input.text)] ?? null) : null;
}

export async function onboard(user: UserDoc, input: Input): Promise<Reply[]> {
  const language: Language = (user.language as Language | undefined) ?? 'mr';

  switch (user.step) {
    case 'language': {
      const chosen = chosenLanguage(input);
      if (!chosen) return [languageReply(WELCOME_ALL)];
      user.language = chosen;
      user.step = 'consent';
      await user.save();
      return [consentReply(chosen)];
    }

    case 'invited': {
      // First message from an elder whom a family member added.
      user.step = 'consent';
      await user.save();
      const intro = t(language, 'invitedIntro', {
        name: user.name ?? '',
        inviter: user.invitedBy ?? '',
      });
      return [{ text: intro, speak: true }, consentReply(language)];
    }

    case 'consent': {
      if (input.buttonId === 'consent:no' || has(NO, input.text)) {
        return [{ ...consentReply(language), text: t(language, 'consentDeclined') }];
      }
      if (input.buttonId !== 'consent:yes' && !has(YES, input.text))
        return [consentReply(language)];
      user.consentAt = new Date();
      // An invited elder already has a name and a role: setup is finished.
      if (user.name && user.role) return finishAsElder(user, language);
      user.step = 'name';
      await user.save();
      return [{ text: t(language, 'askName'), speak: true }];
    }

    case 'name': {
      const name = input.text?.trim().slice(0, 40);
      if (!name) return [{ text: t(language, 'askName'), speak: true }];
      user.name = name;
      if (user.pendingFamilyCode) return finishJoining(user, language);
      user.step = 'role';
      await user.save();
      return [roleReply(user, language)];
    }

    case 'role': {
      if (input.buttonId === 'role:elder' || has(FOR_ME, input.text)) {
        user.role = 'elder';
        return finishAsElder(user, language);
      }
      if (input.buttonId === 'role:family' || has(FOR_PARENT, input.text)) {
        user.role = 'family';
        user.step = 'elder_name';
        await user.save();
        return [{ text: t(language, 'askElderName') }];
      }
      return [roleReply(user, language)];
    }

    case 'elder_name': {
      const elderName = input.text?.trim().slice(0, 40);
      if (!elderName) return [{ text: t(language, 'askElderName') }];
      user.draftElderName = elderName;
      user.step = 'elder_phone';
      await user.save();
      return [{ text: t(language, 'askElderPhone', { elder: elderName }) }];
    }

    case 'elder_phone': {
      const elder = user.draftElderName ?? '';
      const result = await addElder(user, elder, input.text ?? '');
      if (result === 'bad_phone') return [{ text: t(language, 'badPhone') }];
      if (result === 'own_phone') return [{ text: t(language, 'ownPhone') }];
      if (result === 'other_family') return [{ text: t(language, 'elderInOtherFamily') }];
      user.step = 'done';
      user.set('draftElderName', undefined);
      await user.save();
      const code = await ensureFamily(user);
      return [
        { text: t(language, 'elderAdded', { elder, code, link: botLink(language) }) },
        menuReply(user, language),
      ];
    }

    default:
      return [];
  }
}

function consentReply(language: Language): Reply {
  return {
    text: t(language, 'consentAsk'),
    buttons: [
      { id: 'consent:yes', title: t(language, 'consentYes') },
      { id: 'consent:no', title: t(language, 'consentNo') },
    ],
    speak: true,
  };
}

function roleReply(user: UserDoc, language: Language): Reply {
  return {
    text: t(language, 'askRole', { name: user.name ?? '' }),
    buttons: [
      { id: 'role:elder', title: t(language, 'roleElder') },
      { id: 'role:family', title: t(language, 'roleFamily') },
    ],
  };
}

async function finishAsElder(user: UserDoc, language: Language): Promise<Reply[]> {
  user.step = 'done';
  await user.save();
  const code = await ensureFamily(user);
  return [
    { text: t(language, 'welcomeElder', { name: user.name ?? '', code }), speak: true },
    menuReply(user, language),
  ];
}

/** A sibling who started with "JOIN <code>": join that family now that setup is done. */
async function finishJoining(user: UserDoc, language: Language): Promise<Reply[]> {
  const code = user.pendingFamilyCode!;
  user.set('pendingFamilyCode', undefined);
  const result = await joinFamily(user, code);
  if (result !== 'joined') {
    // Wrong code: carry on with normal setup; they can send JOIN again later.
    user.step = 'role';
    await user.save();
    return [{ text: t(language, 'badCode') }, roleReply(user, language)];
  }
  user.role = 'family';
  user.step = 'done';
  await user.save();
  return [{ text: t(language, 'joined') }, menuReply(user, language)];
}
