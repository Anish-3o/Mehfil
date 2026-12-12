import {
  CHOOSE_LANGUAGE_ALL,
  LANGUAGE_LABELS,
  LANGUAGES,
  t,
  type Language,
  type MessageKey,
} from '../i18n/messages';
import type { UserDoc } from '../models/User';
import type { Reply } from './reply';

// WhatsApp lists hold at most 10 rows, so the main menu has the daily things (games,
// family) and "More" has the rest.

const row = (
  id: string,
  title: MessageKey,
  description: MessageKey | null,
  language: Language,
) => ({
  id: `cmd:${id}`,
  title: t(language, title),
  ...(description ? { description: t(language, description) } : {}),
});

export function menuReply(user: UserDoc, language: Language): Reply {
  const rows = [
    row('kodi', 'menuKodi', 'menuKodiDesc', language),
    row('mhani', 'menuMhani', 'menuMhaniDesc', language),
    row('antakshari', 'menuAntakshari', 'menuAntakshariDesc', language),
    row('ukhane', 'menuUkhane', 'menuUkhaneDesc', language),
    row('tambola', 'menuTambola', 'menuTambolaDesc', language),
    row('voice', 'menuVoice', 'menuVoiceDesc', language),
    row('message', 'menuMessage', 'menuMessageDesc', language),
    row('points', 'menuPoints', 'menuPointsDesc', language),
    // The family question is answered by elders.
    ...(user.role === 'elder'
      ? [row('question', 'menuQuestion', 'menuQuestionDesc', language)]
      : []),
    row('more', 'menuMore', 'menuMoreDesc', language),
  ];
  return { text: t(language, 'menuBody'), list: { button: t(language, 'menuButton'), rows } };
}

export function moreReply(user: UserDoc, language: Language): Reply {
  const rows = [
    row('family', 'menuFamily', 'menuFamilyDesc', language),
    // Adding a parent is for family members; it would only confuse an elder's menu.
    ...(user.role === 'family' ? [row('add', 'menuAdd', 'menuAddDesc', language)] : []),
    row('birthday', 'menuBirthday', 'menuBirthdayDesc', language),
    row('medicine', 'menuMedicine', 'menuMedicineDesc', language),
    row('scam', 'menuScam', 'menuScamDesc', language),
    row('feedback', 'menuFeedback', 'menuFeedbackDesc', language),
    row('language', 'menuLanguage', null, language),
    row('help', 'menuHelp', null, language),
  ];
  return { text: t(language, 'moreBody'), list: { button: t(language, 'menuButton'), rows } };
}

/** Language choice, labelled in each language's own script. */
export function languageReply(text = CHOOSE_LANGUAGE_ALL): Reply {
  return {
    text,
    buttons: LANGUAGES.map((lang) => ({ id: `lang:${lang}`, title: LANGUAGE_LABELS[lang] })),
  };
}
