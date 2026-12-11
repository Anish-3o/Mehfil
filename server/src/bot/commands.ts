import { normalize } from '../domain/matching';

// Words people type or say to ask for something, in Marathi, Hindi and English.
// A command must be the whole message ("कोडे"), not just appear in it, so ordinary chat
// ("आज मी कोडे सोडवले") still goes to the friendly chat.

export type Command =
  | {
      kind:
        | 'menu'
        | 'kodi'
        | 'mhani'
        | 'antakshari'
        | 'ukhane'
        | 'tambola'
        | 'family'
        | 'language'
        | 'help'
        | 'delete'
        | 'add';
    }
  | { kind: 'join'; code: string };

const WORDS: Record<Exclude<Command['kind'], 'join'>, string[]> = {
  menu: ['menu', 'मेनू', 'मेन्यू', 'मेनु', 'पर्याय', 'विकल्प', 'options'],
  kodi: ['kodi', 'kode', 'कोडे', 'कोडं', 'कोडी', 'riddle', 'paheli', 'पहेली', 'पहेलियां'],
  mhani: ['mhan', 'mhani', 'म्हण', 'म्हणी', 'proverb', 'कहावत', 'कहावतें', 'मुहावरा'],
  antakshari: ['antakshari', 'अंताक्षरी', 'अंत्याक्षरी', 'अन्ताक्षरी', 'अंतक्षरी'],
  ukhane: ['ukhana', 'ukhane', 'उखाणा', 'उखाणे', 'उखाणं', 'उखाना'],
  tambola: ['tambola', 'housie', 'तंबोला', 'तम्बोला', 'हाउजी', 'हौजी'],
  family: ['code', 'कोड', 'family', 'family code', 'कुटुंब', 'कुटुंब कोड', 'परिवार', 'परिवार कोड'],
  language: ['language', 'भाषा', 'bhasha'],
  help: ['help', 'मदत', 'मदद', 'सहायता'],
  delete: ['delete my data', 'delete', 'माहिती पुसा', 'डेटा हटाओ', 'डेटा मिटाओ'],
  add: ['add', 'add parent', 'जोडा', 'आई बाबांना जोडा', 'जोड़ें', 'माता पिता को जोड़ें'],
};

const LOOKUP = new Map(
  Object.entries(WORDS).flatMap(([kind, words]) =>
    words.map((w) => [normalize(w), kind as Exclude<Command['kind'], 'join'>] as const),
  ),
);

// "JOIN K7M2QX", also "join k7m2qx" or "जॉइन K7M2QX". Codes are letters and digits.
const JOIN = /^(?:join|जॉइन|जोईन)\s*([a-z0-9]{4,8})$/i;

/** The command in a message or a tapped button ("cmd:kodi"), or null for ordinary chat. */
export function matchCommand(text?: string, buttonId?: string): Command | null {
  if (buttonId?.startsWith('cmd:')) {
    const kind = buttonId.slice(4);
    if (kind in WORDS) return { kind: kind as Exclude<Command['kind'], 'join'> };
  }
  if (!text) return null;

  const join = JOIN.exec(text.trim().replace(/[.!।]+$/, ''));
  if (join) return { kind: 'join', code: join[1].toUpperCase() };

  const kind = LOOKUP.get(normalize(text));
  return kind ? { kind } : null;
}
