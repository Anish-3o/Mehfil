// Fixed bot messages in each language. Marathi and Hindi must be checked by a native
// speaker before real users see them (see MEHFIL_PLAN.md, "Rules and risks").
// {placeholders} are filled in by t(). Button titles must stay within 20 characters,
// list row titles within 24 (WhatsApp limits).

export type Language = 'mr' | 'hi' | 'en';
export const LANGUAGES: Language[] = ['mr', 'hi', 'en'];

/** Shown before a language is chosen, so it is in all three languages. */
export const WELCOME_ALL =
  'नमस्कार! 🙏 मी मैफल — गप्पा, कोडी आणि खेळांसाठी तुमचा WhatsApp सोबती.\n' +
  'नमस्ते! मैं महफ़िल हूँ — बातों, पहेलियों और खेलों के लिए आपका WhatsApp साथी।\n' +
  "Hello! I'm Mehfil — your WhatsApp friend for chats, riddles and games.\n\n" +
  'कृपया भाषा निवडा / कृपया भाषा चुनें / Please choose a language:';

export const CHOOSE_LANGUAGE_ALL = 'भाषा निवडा / भाषा चुनें / Choose a language';

export const LANGUAGE_LABELS: Record<Language, string> = {
  mr: 'मराठी',
  hi: 'हिंदी',
  en: 'English',
};

const MESSAGES = {
  // --- errors and limits ---
  error: {
    mr: 'माफ करा, आत्ता काहीतरी अडचण आली. थोड्या वेळाने पुन्हा प्रयत्न करा.',
    hi: 'माफ़ कीजिए, अभी कुछ गड़बड़ हो गई। थोड़ी देर बाद फिर कोशिश करें।',
    en: 'Sorry, something went wrong. Please try again in a little while.',
  },
  unsupported: {
    mr: 'सध्या कृपया फक्त व्हॉइस नोट किंवा लिहिलेला संदेश पाठवा.',
    hi: 'अभी के लिए कृपया सिर्फ़ वॉइस नोट या लिखा हुआ संदेश भेजें।',
    en: 'For now, please send a voice note or a text message.',
  },
  didntHear: {
    mr: 'माफ करा, नीट ऐकू आलं नाही. कृपया पुन्हा बोलून पाठवा.',
    hi: 'माफ़ कीजिए, ठीक से सुनाई नहीं दिया। कृपया फिर से बोलकर भेजें।',
    en: "Sorry, I couldn't hear that clearly. Please send it again.",
  },
  voiceNotSetUp: {
    mr: 'आत्ता व्हॉइस नोट समजण्याची सोय चालू नाही. कृपया लिहून पाठवा.',
    hi: 'अभी वॉइस नोट समझने की सुविधा चालू नहीं है। कृपया लिखकर भेजें।',
    en: "Voice notes aren't available right now. Please type your message.",
  },
  declined: {
    mr: 'माफ करा, यावर मी उत्तर देऊ शकत नाही. आपण दुसऱ्या कशाबद्दल बोलूया का?',
    hi: 'माफ़ कीजिए, इस बारे में जवाब देना संभव नहीं है। क्या हम किसी और बात पर बात करें?',
    en: "Sorry, I can't help with that. Shall we talk about something else?",
  },

  // --- onboarding ---
  consentAsk: {
    mr: 'सुरुवात करण्यापूर्वी: तुमचं नाव, संदेश, खेळांचे गुण आणि गप्पांमधून तुमचा मूड (आनंदी/उदास) आम्ही सुरक्षित ठेवू, फक्त तुम्हाला आणि तुमच्या कुटुंबाला मदत करण्यासाठी. कधीही "माहिती पुसा" असं पाठवून सगळं पुसता येईल.\n\nचालेल का?',
    hi: 'शुरू करने से पहले: आपका नाम, संदेश, खेलों के अंक और बातचीत से आपका मूड (खुश/उदास) हम सुरक्षित रखेंगे, सिर्फ़ आपकी और आपके परिवार की मदद के लिए। कभी भी "डेटा हटाओ" भेजकर सब मिटा सकते हैं।\n\nक्या आप सहमत हैं?',
    en: 'Before we start: we\'ll safely keep your name, messages, game scores and your mood from our chats (happy/low), only to help you and your family. Send "DELETE MY DATA" any time to erase everything.\n\nIs that okay?',
  },
  consentYes: { mr: 'हो, चालेल', hi: 'हाँ, ठीक है', en: 'Yes, okay' },
  consentNo: { mr: 'नको', hi: 'नहीं', en: 'No' },
  consentDeclined: {
    mr: 'ठीक आहे. तुमचं उत्तर लक्षात राहावं म्हणून फक्त तुमचा नंबर आणि भाषा ठेवू. मन बदललं तर "हो, चालेल" दाबा.',
    hi: 'कोई बात नहीं। आपका जवाब याद रखने के लिए सिर्फ़ आपका नंबर और भाषा रखेंगे। मन बदले तो "हाँ, ठीक है" दबाएँ।',
    en: 'No problem. We\'ll keep only your number and language so we remember your answer. If you change your mind, tap "Yes, okay".',
  },
  askName: {
    mr: 'धन्यवाद! 🙏 तुमचं नाव काय? लिहून किंवा बोलून पाठवा.',
    hi: 'धन्यवाद! 🙏 आपका नाम क्या है? लिखकर या बोलकर भेजें।',
    en: "Thank you! 🙏 What's your name? Type it or send a voice note.",
  },
  askRole: {
    mr: '{name}, मैफल कोणासाठी वापरणार?',
    hi: '{name}, महफ़िल किसके लिए इस्तेमाल करेंगे?',
    en: '{name}, who is Mehfil for?',
  },
  roleElder: { mr: 'माझ्यासाठी', hi: 'मेरे लिए', en: 'For me' },
  roleFamily: { mr: 'आई-बाबांसाठी', hi: 'माता-पिता के लिए', en: 'For my parent' },
  welcomeElder: {
    mr: 'स्वागत आहे, {name}! 🌼\nरोज गप्पा मारूया, कोडी सोडवूया आणि म्हणी खेळूया.\n\nतुमच्या मुलांना हा कोड पाठवा, म्हणजे तेही मैफलमध्ये सामील होतील: JOIN {code}',
    hi: 'स्वागत है, {name}! 🌼\nरोज़ बातें करेंगे, पहेलियाँ सुलझाएँगे और कहावतें खेलेंगे।\n\nअपने बच्चों को यह कोड भेजें, ताकि वे भी महफ़िल से जुड़ सकें: JOIN {code}',
    en: "Welcome, {name}! 🌼\nLet's chat every day, solve riddles and play proverb games.\n\nSend this code to your children so they can join your Mehfil: JOIN {code}",
  },
  askElderName: {
    mr: 'छान! तुम्ही तुमच्या आई/बाबांना काय म्हणता? (उदा. आई, बाबा, आजी, आजोबा)',
    hi: 'बढ़िया! आप अपने माता/पिता को क्या कहकर बुलाते हैं? (जैसे माँ, पापा, दादी, दादाजी)',
    en: 'Lovely! What do you call your parent? (e.g. Aai, Baba, Mummy, Papa)',
  },
  askElderPhone: {
    mr: '{elder} यांचा WhatsApp नंबर पाठवा (10 अंकी).',
    hi: '{elder} का WhatsApp नंबर भेजें (10 अंकों का)।',
    en: "Send {elder}'s WhatsApp number (10 digits).",
  },
  badPhone: {
    mr: 'हा नंबर बरोबर वाटत नाही. कृपया 10 अंकी मोबाईल नंबर पाठवा, उदा. 9876543210.',
    hi: 'यह नंबर सही नहीं लग रहा। कृपया 10 अंकों का मोबाइल नंबर भेजें, जैसे 9876543210।',
    en: "That number doesn't look right. Please send a 10-digit mobile number, e.g. 9876543210.",
  },
  ownPhone: {
    mr: 'हा तुमचाच नंबर आहे 🙂 कृपया आई/बाबांचा नंबर पाठवा.',
    hi: 'यह तो आपका ही नंबर है 🙂 कृपया माता/पिता का नंबर भेजें।',
    en: "That's your own number 🙂 Please send your parent's number.",
  },
  elderInOtherFamily: {
    mr: 'हा नंबर आधीच दुसऱ्या कुटुंबात जोडलेला आहे. त्या कुटुंबाचा JOIN कोड मागा.',
    hi: 'यह नंबर पहले से किसी दूसरे परिवार में जुड़ा है। उस परिवार का JOIN कोड माँगें।',
    en: 'That number is already in another family. Ask them for their JOIN code.',
  },
  elderAdded: {
    mr: '✅ {elder} यांना तुमच्या कुटुंबात जोडलं!\n\nआता {elder} यांना या नंबरवर "नमस्कार" पाठवायला सांगा{link}. WhatsApp च्या नियमांमुळे पहिला संदेश त्यांच्याकडून यायला हवा.\n\nभावंडांना हा कोड पाठवा: JOIN {code}',
    hi: '✅ {elder} को आपके परिवार में जोड़ दिया!\n\nअब {elder} से इस नंबर पर "नमस्ते" भेजने को कहें{link}। WhatsApp के नियमों के कारण पहला संदेश उनकी तरफ़ से आना ज़रूरी है।\n\nभाई-बहनों को यह कोड भेजें: JOIN {code}',
    en: '✅ {elder} is added to your family!\n\nNow ask {elder} to send "Namaskar" to this number{link}. WhatsApp\'s rules mean the first message has to come from them.\n\nSend this code to your siblings: JOIN {code}',
  },
  invitedIntro: {
    mr: 'नमस्कार {name}! 🙏 {inviter} यांनी तुम्हाला मैफलमध्ये जोडलं आहे — गप्पा, कोडी आणि खेळांसाठी तुमचा WhatsApp सोबती.',
    hi: 'नमस्ते {name}! 🙏 {inviter} ने आपको महफ़िल से जोड़ा है — बातों, पहेलियों और खेलों के लिए आपका WhatsApp साथी।',
    en: 'Namaste {name}! 🙏 {inviter} has added you to Mehfil — your WhatsApp friend for chats, riddles and games.',
  },
  joined: {
    mr: '✅ तुम्ही कुटुंबात सामील झालात! 🎉',
    hi: '✅ आप परिवार से जुड़ गए! 🎉',
    en: "✅ You've joined the family! 🎉",
  },
  badCode: {
    mr: 'हा कोड सापडला नाही. कृपया तपासून पुन्हा पाठवा, उदा. JOIN K7M2QX.',
    hi: 'यह कोड नहीं मिला। कृपया जाँचकर फिर भेजें, जैसे JOIN K7M2QX।',
    en: "We couldn't find that code. Please check it and send again, e.g. JOIN K7M2QX.",
  },
  alreadyInFamily: {
    mr: 'तुम्ही आधीच एका कुटुंबात आहात.',
    hi: 'आप पहले से एक परिवार में हैं।',
    en: "You're already in a family.",
  },
  familyCode: {
    mr: 'तुमच्या कुटुंबाचा कोड: JOIN {code}\nहा कोड भावंडांना किंवा मुलांना पाठवा.',
    hi: 'आपके परिवार का कोड: JOIN {code}\nयह कोड भाई-बहनों या बच्चों को भेजें।',
    en: 'Your family code: JOIN {code}\nSend it to your siblings or children.',
  },
  languageChanged: {
    mr: 'ठीक आहे, आता आपण मराठीत बोलूया.',
    hi: 'ठीक है, अब हम हिंदी में बात करेंगे।',
    en: "Okay, we'll talk in English now.",
  },

  // --- menu and help ---
  menuBody: { mr: 'आज काय करूया? 🌼', hi: 'आज क्या करें? 🌼', en: 'What shall we do today? 🌼' },
  menuButton: { mr: 'पर्याय', hi: 'विकल्प', en: 'Options' },
  menuKodi: { mr: '🪷 कोडे', hi: '🪷 पहेली', en: '🪷 Riddle' },
  menuKodiDesc: { mr: 'एक मजेशीर कोडं सोडवा', hi: 'एक मज़ेदार पहेली सुलझाएँ', en: 'Solve a fun riddle' },
  menuMhani: { mr: '📜 म्हण पूर्ण करा', hi: '📜 कहावत पूरी करें', en: '📜 Finish the proverb' },
  menuMhaniDesc: {
    mr: 'जुन्या म्हणी आठवूया',
    hi: 'पुरानी कहावतें याद करें',
    en: 'Remember old sayings',
  },
  menuAdd: { mr: '👵 आई/बाबांना जोडा', hi: '👵 माता/पिता को जोड़ें', en: '👵 Add a parent' },
  menuAddDesc: {
    mr: 'कुटुंबात ज्येष्ठ व्यक्ती जोडा',
    hi: 'परिवार में बुज़ुर्ग जोड़ें',
    en: 'Add an elder to your family',
  },
  menuFamily: { mr: '👪 कुटुंब कोड', hi: '👪 परिवार कोड', en: '👪 Family code' },
  menuFamilyDesc: {
    mr: 'भावंडांना जोडण्यासाठी',
    hi: 'भाई-बहनों को जोड़ने के लिए',
    en: 'To invite siblings',
  },
  menuLanguage: { mr: '🌐 भाषा बदला', hi: '🌐 भाषा बदलें', en: '🌐 Change language' },
  menuHelp: { mr: '❓ मदत', hi: '❓ मदद', en: '❓ Help' },
  help: {
    mr: 'कसं वापरायचं:\n💬 काहीही लिहा किंवा बोला — गप्पा मारूया\n🪷 "कोडे" — एक कोडं\n📜 "म्हण" — म्हण पूर्ण करा\n📋 "मेनू" — सगळे पर्याय\n👪 "कोड" — कुटुंबाचा कोड\n🌐 "भाषा" — भाषा बदला\n🗑️ "माहिती पुसा" — सगळी माहिती पुसा',
    hi: 'कैसे इस्तेमाल करें:\n💬 कुछ भी लिखें या बोलें — बातें करेंगे\n🪷 "पहेली" — एक पहेली\n📜 "कहावत" — कहावत पूरी करें\n📋 "मेनू" — सारे विकल्प\n👪 "कोड" — परिवार का कोड\n🌐 "भाषा" — भाषा बदलें\n🗑️ "डेटा हटाओ" — सारी जानकारी मिटाएँ',
    en: 'How to use Mehfil:\n💬 Type or say anything — let\'s chat\n🪷 "riddle" — a riddle\n📜 "proverb" — finish a proverb\n📋 "menu" — all options\n👪 "code" — your family code\n🌐 "language" — change language\n🗑️ "delete my data" — erase everything',
  },

  // --- games ---
  kodiQuestion: {
    mr: '🪷 कोडं ओळखा:\n\n{question}\n\nउत्तर लिहा किंवा बोलून पाठवा.',
    hi: '🪷 पहेली बूझो:\n\n{question}\n\nजवाब लिखें या बोलकर भेजें।',
    en: '🪷 Guess the riddle:\n\n{question}\n\nType or say your answer.',
  },
  mhaniQuestion: {
    mr: '📜 म्हण पूर्ण करा:\n\n{question}\n\nउत्तर लिहा किंवा बोलून पाठवा.',
    hi: '📜 कहावत पूरी करें:\n\n{question}\n\nजवाब लिखें या बोलकर भेजें।',
    en: '📜 Finish the proverb:\n\n{question}\n\nType or say your answer.',
  },
  correct: {
    mr: '✅ बरोबर! +{points} गुण 🎉 एकूण गुण: {total}',
    hi: '✅ सही जवाब! +{points} अंक 🎉 कुल अंक: {total}',
    en: '✅ Correct! +{points} points 🎉 Total: {total}',
  },
  tryAgain: {
    mr: 'अगदी जवळ! पुन्हा प्रयत्न करा 🙂\nसंकेत: उत्तराची सुरुवात "{hint}" ने होते.',
    hi: 'बस थोड़ा सा! फिर से कोशिश करें 🙂\nसंकेत: जवाब "{hint}" से शुरू होता है।',
    en: 'So close! Try once more 🙂\nHint: the answer starts with "{hint}".',
  },
  reveal: {
    mr: 'उत्तर होतं: {answer} 🙂',
    hi: 'जवाब था: {answer} 🙂',
    en: 'The answer was: {answer} 🙂',
  },
  playAgain: { mr: 'आणखी एक खेळूया?', hi: 'एक और खेलें?', en: 'Play another?' },
  btnMore: { mr: 'आणखी एक', hi: 'एक और', en: 'Another one' },
  btnMenu: { mr: 'मेनू', hi: 'मेनू', en: 'Menu' },
  btnReveal: { mr: 'उत्तर सांगा', hi: 'जवाब बताओ', en: 'Show answer' },

  // --- delete my data ---
  deleteConfirm: {
    mr: 'नक्की? तुमचं नाव, संदेश, गुण आणि मूडच्या नोंदी कायमच्या पुसल्या जातील.',
    hi: 'पक्का? आपका नाम, संदेश, अंक और मूड की जानकारी हमेशा के लिए मिट जाएगी।',
    en: 'Are you sure? Your name, messages, scores and mood notes will be erased for good.',
  },
  deleteYes: { mr: 'हो, पुसा', hi: 'हाँ, मिटाओ', en: 'Yes, erase' },
  deleteNo: { mr: 'नको', hi: 'नहीं', en: 'No' },
  deleted: {
    mr: 'तुमची सगळी माहिती पुसली आहे. पुन्हा कधीही "नमस्कार" पाठवून सुरू करू शकता. 🙏',
    hi: 'आपकी सारी जानकारी मिटा दी गई है। फिर कभी भी "नमस्ते" भेजकर शुरू कर सकते हैं। 🙏',
    en: 'All your data has been erased. Send "Hi" any time to start again. 🙏',
  },
  deleteCancelled: {
    mr: 'ठीक आहे, काहीही पुसलं नाही.',
    hi: 'ठीक है, कुछ नहीं मिटाया।',
    en: 'Okay, nothing was erased.',
  },
} satisfies Record<string, Record<Language, string>>;

export type MessageKey = keyof typeof MESSAGES;

/** A message in the given language, with {placeholders} filled in. */
export function t(
  language: Language,
  key: MessageKey,
  params: Record<string, string | number> = {},
): string {
  return MESSAGES[key][language].replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}
