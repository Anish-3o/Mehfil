import { normalize } from '../domain/matching';

// Words people type or say to ask for something, in Marathi, Hindi and English.
// A command must be the whole message ("कोडे"), not just appear in it, so ordinary chat
// ("आज मी कोडे सोडवले") still goes to the friendly chat.

const WORDS = {
  menu: ['menu', 'मेनू', 'मेन्यू', 'मेनु', 'पर्याय', 'विकल्प', 'options'],
  more: ['more', 'आणखी', 'आणखी पर्याय', 'और विकल्प'],
  kodi: ['kodi', 'kode', 'कोडे', 'कोडं', 'कोडी', 'riddle', 'paheli', 'पहेली', 'पहेलियां'],
  mhani: ['mhan', 'mhani', 'म्हण', 'म्हणी', 'proverb', 'कहावत', 'कहावतें', 'मुहावरा'],
  antakshari: ['antakshari', 'अंताक्षरी', 'अंत्याक्षरी', 'अन्ताक्षरी', 'अंतक्षरी'],
  ukhane: ['ukhana', 'ukhane', 'उखाणा', 'उखाणे', 'उखाणं', 'उखाना'],
  tambola: ['tambola', 'housie', 'तंबोला', 'तम्बोला', 'हाउजी', 'हौजी'],
  message: ['message', 'msg', 'संदेश', 'मेसेज', 'संदेश पाठवा', 'संदेश भेजें', 'message family'],
  points: ['points', 'score', 'leaderboard', 'गुण', 'अंक', 'स्कोर'],
  question: ['question', 'प्रश्न', 'सवाल', 'आठवण', 'याद'],
  birthday: [
    'birthday',
    'my birthday',
    'वाढदिवस',
    'माझा वाढदिवस',
    'जन्मदिन',
    'मेरा जन्मदिन',
    'जन्मदिवस',
  ],
  voice: ['voice', 'voice corner', 'आवाज', 'आवाज कोपरा'],
  ovi: ['ovi', 'ओवी', 'ओव्या', 'जात्यावरच्या ओव्या'],
  abhang: ['abhang', 'bhajan', 'अभंग', 'भजन'],
  katha: ['story', 'katha', 'kathakathan', 'गोष्ट', 'गोष्टी', 'कथाकथन', 'कहानी', 'किस्सा'],
  kavita: ['poem', 'kavita', 'कविता'],
  recipe: ['recipe', 'रेसिपी', 'पाककृती', 'रसोई', 'आजीची रसोई', 'नुस्खा', 'व्यंजन'],
  ask: [
    'ask',
    'ask aaji',
    'ask ajoba',
    'advice',
    'सल्ला',
    'आजीला विचारा',
    'आजोबांना विचारा',
    'सलाह',
    'दादी से पूछो',
    'नानी से पूछो',
  ],
  capsule: ['time capsule', 'capsule', 'टाइम कॅप्सूल', 'कॅप्सूल', 'टाइम कैप्सूल', 'कैप्सूल'],
  treasure: ['treasure', 'family treasure', 'खजिना', 'खजाना'],
  radio: ['radio', 'mehfil radio', 'रेडिओ', 'रेडियो', 'मैफल रेडिओ', 'महफिल रेडियो'],
  farmaish: ['farmaish', 'dedication', 'फर्माईश', 'फर्माइश', 'फरमाइश', 'फ़रमाइश'],
  year: ['year', 'year in review', 'my year', 'वर्ष', 'वर्षाचा आढावा', 'साल', 'साल की झलक'],
  privacy: ['privacy', 'privacy policy', 'terms', 'गोपनीयता', 'प्रायव्हसी', 'प्राइवेसी'],
  plan: [
    'plan',
    'family plan',
    'subscribe',
    'subscription',
    'pay',
    'payment',
    'प्लॅन',
    'फॅमिली प्लॅन',
    'प्लान',
    'फ़ैमिली प्लान',
    'सदस्यता',
    'पेमेंट',
  ],
  care: ['care', 'health', 'तब्येत', 'आरोग्य', 'सेहत', 'स्वास्थ्य', 'health and wari'],
  wari: ['wari', 'virtual wari', 'वारी', 'पंढरपूर वारी', 'walk', 'walking', 'चालणे', 'चालणं', 'पैदल'],
  yoga: ['yoga', 'योग', 'योगा', 'प्राणायाम', 'pranayam', 'pranayama', 'व्यायाम', 'exercise'],
  doctor: [
    'doctor',
    'doctor visit',
    'doctors advice',
    'डॉक्टर',
    'डॉक्टरांचा सल्ला',
    'डॉक्टर की सलाह',
    'दवाखाना',
  ],
  medicine: [
    'medicine',
    'medicines',
    'औषध',
    'औषधे',
    'औषधं',
    'गोळ्या',
    'गोळी',
    'दवा',
    'दवाई',
    'दवाइयां',
    'दवाइयाँ',
  ],
  taken: [
    'taken',
    'given',
    'घेतली',
    'घेतल्या',
    'घेतलं',
    'घेतले',
    'औषध घेतलं',
    'गोळी घेतली',
    'ले ली',
    'दवा ले ली',
    'दवाई ले ली',
  ],
  scam: [
    'scam',
    'scam check',
    'fraud',
    'fake',
    'is this true',
    'is this real',
    'real or scam',
    'फसवणूक',
    'फसवं',
    'खरं की फसवं',
    'खरं आहे का',
    'फ्रॉड',
    'फेक',
    'धोखा',
    'ठगी',
    'सच या धोखा',
    'क्या यह सच है',
  ],
  feedback: ['feedback', 'suggestion', 'अभिप्राय', 'प्रतिक्रिया', 'राय', 'सुझाव', 'सूचना'],
  sos: [
    'sos',
    'emergency',
    'help me',
    'urgent',
    'वाचवा',
    'बचाओ',
    'मदत करा',
    'मदद करो',
    'मदद चाहिए',
    'इमर्जन्सी',
    'इमरजेंसी',
  ],
  family: ['code', 'कोड', 'family', 'family code', 'कुटुंब', 'कुटुंब कोड', 'परिवार', 'परिवार कोड'],
  language: ['language', 'भाषा', 'bhasha'],
  help: ['help', 'मदत', 'मदद', 'सहायता'],
  delete: ['delete my data', 'delete', 'माहिती पुसा', 'डेटा हटाओ', 'डेटा मिटाओ'],
  add: ['add', 'add parent', 'जोडा', 'आई बाबांना जोडा', 'जोड़ें', 'माता पिता को जोड़ें'],
} satisfies Record<string, string[]>;

export type SimpleCommand = keyof typeof WORDS;
export type Command = { kind: SimpleCommand } | { kind: 'join'; code: string };

const LOOKUP = new Map(
  Object.entries(WORDS).flatMap(([kind, words]) =>
    words.map((w) => [normalize(w), kind as SimpleCommand] as const),
  ),
);

// "JOIN K7M2QX", also "join k7m2qx" or "जॉइन K7M2QX". Codes are letters and digits.
const JOIN = /^(?:join|जॉइन|जोईन)\s*([a-z0-9]{4,8})$/i;

/** The command in a message or a tapped button ("cmd:kodi"), or null for ordinary chat. */
export function matchCommand(text?: string, buttonId?: string): Command | null {
  if (buttonId?.startsWith('cmd:')) {
    const kind = buttonId.slice(4);
    if (kind in WORDS) return { kind: kind as SimpleCommand };
  }
  if (!text) return null;

  const join = JOIN.exec(text.trim().replace(/[.!।]+$/, ''));
  if (join) return { kind: 'join', code: join[1].toUpperCase() };

  const kind = LOOKUP.get(normalize(text));
  return kind ? { kind } : null;
}
