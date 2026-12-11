import {
  CHOOSE_LANGUAGE_ALL,
  LANGUAGE_LABELS,
  LANGUAGES,
  t,
  type Language,
} from '../i18n/messages';
import type { UserDoc } from '../models/User';
import type { Reply } from './reply';

export function menuReply(user: UserDoc, language: Language): Reply {
  const rows = [
    { id: 'cmd:kodi', title: t(language, 'menuKodi'), description: t(language, 'menuKodiDesc') },
    { id: 'cmd:mhani', title: t(language, 'menuMhani'), description: t(language, 'menuMhaniDesc') },
    {
      id: 'cmd:antakshari',
      title: t(language, 'menuAntakshari'),
      description: t(language, 'menuAntakshariDesc'),
    },
    {
      id: 'cmd:ukhane',
      title: t(language, 'menuUkhane'),
      description: t(language, 'menuUkhaneDesc'),
    },
    {
      id: 'cmd:tambola',
      title: t(language, 'menuTambola'),
      description: t(language, 'menuTambolaDesc'),
    },
    // Adding a parent is for family members; it would only confuse an elder's menu.
    ...(user.role === 'family'
      ? [{ id: 'cmd:add', title: t(language, 'menuAdd'), description: t(language, 'menuAddDesc') }]
      : []),
    {
      id: 'cmd:family',
      title: t(language, 'menuFamily'),
      description: t(language, 'menuFamilyDesc'),
    },
    { id: 'cmd:language', title: t(language, 'menuLanguage') },
    { id: 'cmd:help', title: t(language, 'menuHelp') },
  ];
  return { text: t(language, 'menuBody'), list: { button: t(language, 'menuButton'), rows } };
}

/** Language choice, labelled in each language's own script. */
export function languageReply(text = CHOOSE_LANGUAGE_ALL): Reply {
  return {
    text,
    buttons: LANGUAGES.map((lang) => ({ id: `lang:${lang}`, title: LANGUAGE_LABELS[lang] })),
  };
}
