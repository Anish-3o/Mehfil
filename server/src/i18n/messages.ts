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
  menuAntakshari: { mr: '🎵 अंताक्षरी', hi: '🎵 अंताक्षरी', en: '🎵 Antakshari' },
  menuAntakshariDesc: {
    mr: 'गाण्याच्या शेवटच्या अक्षरावरून गाणं',
    hi: 'आख़िरी अक्षर से अगला गाना',
    en: 'Sing a song from the last letter',
  },
  menuUkhane: { mr: '💍 उखाणा', hi: '💍 उखाणा', en: '💍 Ukhana' },
  menuUkhaneDesc: {
    mr: 'उखाणा घ्या आणि गुण मिळवा',
    hi: 'नाम वाली तुकबंदी सुनाएँ, अंक पाएँ',
    en: 'Say a rhyming name couplet, get points',
  },
  menuTambola: { mr: '🎱 तंबोला', hi: '🎱 तंबोला', en: '🎱 Tambola' },
  menuTambolaDesc: {
    mr: 'तिकीट घ्या, नंबर ऐका, दावा करा',
    hi: 'टिकट लें, नंबर सुनें, दावा करें',
    en: 'Get a ticket, hear numbers, claim prizes',
  },
  menuMessage: { mr: '💌 कुटुंबाला संदेश', hi: '💌 परिवार को संदेश', en: '💌 Message family' },
  menuMessageDesc: {
    mr: 'लिहून किंवा बोलून संदेश पाठवा',
    hi: 'लिखकर या बोलकर संदेश भेजें',
    en: 'Send a typed or voice message',
  },
  menuPoints: { mr: '🏆 कुटुंबाचे गुण', hi: '🏆 परिवार के अंक', en: '🏆 Family points' },
  menuPointsDesc: {
    mr: 'या आठवड्यात कोण पुढे?',
    hi: 'इस हफ़्ते कौन आगे?',
    en: "Who's ahead this week?",
  },
  menuQuestion: { mr: '🗣️ आठवण सांगा', hi: '🗣️ याद सुनाइए', en: '🗣️ Share a memory' },
  menuQuestionDesc: {
    mr: 'एका प्रश्नाचं उत्तर कुटुंबाला पाठवा',
    hi: 'एक सवाल का जवाब परिवार को भेजें',
    en: 'Answer a question for your family',
  },
  menuMore: { mr: '⚙️ आणखी', hi: '⚙️ और', en: '⚙️ More' },
  menuMoreDesc: {
    mr: 'कुटुंब कोड, भाषा, मदत',
    hi: 'परिवार कोड, भाषा, मदद',
    en: 'Family code, language, help',
  },
  moreBody: { mr: 'आणखी पर्याय:', hi: 'और विकल्प:', en: 'More options:' },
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
    mr: 'कसं वापरायचं:\n💬 काहीही लिहा किंवा बोला — गप्पा मारूया\n🪷 "कोडे" — एक कोडं\n📜 "म्हण" — म्हण पूर्ण करा\n🎵 "अंताक्षरी" — गाण्यांचा खेळ\n💍 "उखाणा" — उखाणा घ्या\n🎱 "तंबोला" — तंबोला खेळा\n💌 "संदेश" — कुटुंबाला संदेश\n🏆 "गुण" — कुटुंबाचे गुण\n🆘 "वाचवा" — कुटुंबाला लगेच कळवा\n📋 "मेनू" — सगळे पर्याय\n👪 "कोड" — कुटुंबाचा कोड\n🌐 "भाषा" — भाषा बदला\n🗑️ "माहिती पुसा" — सगळी माहिती पुसा',
    hi: 'कैसे इस्तेमाल करें:\n💬 कुछ भी लिखें या बोलें — बातें करेंगे\n🪷 "पहेली" — एक पहेली\n📜 "कहावत" — कहावत पूरी करें\n🎵 "अंताक्षरी" — गानों का खेल\n💍 "उखाणा" — नाम वाली तुकबंदी\n🎱 "तंबोला" — तंबोला खेलें\n💌 "संदेश" — परिवार को संदेश\n🏆 "अंक" — परिवार के अंक\n🆘 "बचाओ" — परिवार को तुरंत खबर\n📋 "मेनू" — सारे विकल्प\n👪 "कोड" — परिवार का कोड\n🌐 "भाषा" — भाषा बदलें\n🗑️ "डेटा हटाओ" — सारी जानकारी मिटाएँ',
    en: 'How to use Mehfil:\n💬 Type or say anything — let\'s chat\n🪷 "riddle" — a riddle\n📜 "proverb" — finish a proverb\n🎵 "antakshari" — the song game\n💍 "ukhana" — a rhyming name couplet\n🎱 "tambola" — play Tambola\n💌 "message" — message your family\n🏆 "points" — family points\n🆘 "SOS" — alert your family at once\n📋 "menu" — all options\n👪 "code" — your family code\n🌐 "language" — change language\n🗑️ "delete my data" — erase everything',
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
  btnStop: { mr: 'खेळ थांबवा', hi: 'खेल रोकें', en: 'Stop game' },
  gameStopped: {
    mr: 'ठीक आहे, खेळ थांबवला. या खेळात {score} गुण मिळाले. एकूण गुण: {total} 🌼',
    hi: 'ठीक है, खेल रोक दिया। इस खेल में {score} अंक मिले। कुल अंक: {total} 🌼',
    en: 'Okay, game stopped. You got {score} points this game. Total: {total} 🌼',
  },

  // Antakshari. {song} is a song title, {letter} the letter the next song must start with.
  antakshariStart: {
    mr: '🎵 अंताक्षरी सुरू!\nमाझं गाणं: «{song}»\n\nआता तुमची पाळी: «{letter}» ने सुरू होणारं गाणं लिहा किंवा गाऊन पाठवा 🎤',
    hi: '🎵 अंताक्षरी शुरू!\nमेरा गाना: «{song}»\n\nअब आपकी बारी: «{letter}» से शुरू होने वाला गाना लिखें या गाकर भेजें 🎤',
    en: '🎵 Antakshari begins!\nMy song: «{song}»\n\nYour turn: type or sing a song starting with «{letter}» 🎤',
  },
  antakshariNext: {
    mr: 'वा! 👏 +5 गुण\nमाझं गाणं: «{song}»\n\nतुमचं अक्षर: «{letter}»',
    hi: 'वाह! 👏 +5 अंक\nमेरा गाना: «{song}»\n\nआपका अक्षर: «{letter}»',
    en: 'Wonderful! 👏 +5 points\nMy song: «{song}»\n\nYour letter: «{letter}»',
  },
  antakshariWrongLetter: {
    mr: 'हं, हे गाणं «{letter}» ने सुरू होत नाही. आणखी एकदा प्रयत्न करा 🙂',
    hi: 'हम्म, यह गाना «{letter}» से शुरू नहीं होता। एक बार और कोशिश करें 🙂',
    en: "Hmm, that song doesn't start with «{letter}». Try once more 🙂",
  },
  antakshariTooShort: {
    mr: 'गाण्याची पूर्ण ओळ लिहा किंवा गाऊन पाठवा 🙂 (अक्षर: «{letter}»)',
    hi: 'गाने की पूरी पंक्ति लिखें या गाकर भेजें 🙂 (अक्षर: «{letter}»)',
    en: 'Please type or sing a full line of the song 🙂 (letter: «{letter}»)',
  },
  antakshariRepeat: {
    mr: 'हे गाणं आधीच झालं! दुसरं गाणं आठवा 🙂 (अक्षर: «{letter}»)',
    hi: 'यह गाना पहले ही हो गया! कोई दूसरा याद कीजिए 🙂 (अक्षर: «{letter}»)',
    en: 'That one was already sung! Think of another 🙂 (letter: «{letter}»)',
  },
  antakshariBotStuck: {
    mr: '«{letter}» वरून मला एकही गाणं आठवत नाही! 😅 तुम्ही जिंकलात! 🏆\nया खेळात {score} गुण. एकूण गुण: {total}',
    hi: '«{letter}» से मुझे कोई गाना याद नहीं आ रहा! 😅 आप जीत गए! 🏆\nइस खेल में {score} अंक। कुल अंक: {total}',
    en: "I can't think of a single song with «{letter}»! 😅 You win! 🏆\n{score} points this game. Total: {total}",
  },
  antakshariChampion: {
    mr: 'वा! तुम्ही {turns} गाणी म्हटलीत! तुम्ही अंताक्षरीचे विजेते! 🏆\nया खेळात {score} गुण. एकूण गुण: {total}',
    hi: 'वाह! आपने {turns} गाने गाए! आप अंताक्षरी के विजेता हैं! 🏆\nइस खेल में {score} अंक। कुल अंक: {total}',
    en: 'Wow! You sang {turns} songs! You are the Antakshari champion! 🏆\n{score} points this game. Total: {total}',
  },
  antakshariOver: {
    mr: 'या वेळी «{letter}» वर अडकलो! {example}\nया खेळात {score} गुण. एकूण गुण: {total} 🌼',
    hi: 'इस बार «{letter}» पर अटक गए! {example}\nइस खेल में {score} अंक। कुल अंक: {total} 🌼',
    en: 'Stuck on «{letter}» this time! {example}\n{score} points this game. Total: {total} 🌼',
  },
  antakshariExample: {
    mr: 'उदा. «{song}»',
    hi: 'जैसे «{song}»',
    en: 'For example «{song}»',
  },

  // Ukhane
  ukhaneStart: {
    mr: '💍 उखाणा घ्या!\nनाव घेण्याची आपली जुनी गोड परंपरा. उदाहरण:\n\n{example}\n\nआता तुमचा उखाणा लिहा किंवा बोलून पाठवा 🎤',
    hi: '💍 उखाणा!\nमहाराष्ट्र की प्यारी परंपरा: एक छोटी तुकबंदी, जिसमें जीवनसाथी का नाम आता है। उदाहरण (मराठी में):\n\n{example}\n\nअब अपना उखाणा किसी भी भाषा में लिखें या बोलकर भेजें 🎤',
    en: "💍 Ukhana!\nA sweet Maharashtrian tradition: a short rhyming couplet with your spouse's name in it. An example (in Marathi):\n\n{example}\n\nNow type or say your own, in any language 🎤",
  },
  ukhaneScore: {
    mr: '{comment}\n\n⭐ गुण: {score}/10. एकूण गुण: {total}',
    hi: '{comment}\n\n⭐ अंक: {score}/10। कुल अंक: {total}',
    en: '{comment}\n\n⭐ Score: {score}/10. Total: {total}',
  },
  ukhaneTryAgain: {
    mr: '{comment}\n\nपुन्हा प्रयत्न करा 🙂',
    hi: '{comment}\n\nफिर से कोशिश करें 🙂',
    en: '{comment}\n\nGive it another try 🙂',
  },
  ukhaneNoJudge: {
    mr: 'माफ करा, आत्ता उखाणा तपासता आला नाही. पुन्हा पाठवून पाहा.',
    hi: 'माफ़ कीजिए, अभी उखाणा जाँच नहीं पाए। फिर से भेजकर देखें।',
    en: "Sorry, I couldn't judge that just now. Please send it again.",
  },

  // Tambola. {ticket} is the ticket drawn as three rows.
  tambolaStart: {
    mr: '🎱 तंबोला! हे तुमचं तिकीट:\n\n{ticket}\n\n"पुढचे नंबर" दाबा, नंबर ऐका, आणि पूर्ण झालं की "दावा करा"!',
    hi: '🎱 तंबोला! यह आपका टिकट है:\n\n{ticket}\n\n"अगले नंबर" दबाएँ, नंबर सुनें, और पूरा होते ही "दावा करें"!',
    en: '🎱 Tambola! Here is your ticket:\n\n{ticket}\n\nTap "Next numbers", listen, and "Claim" when you complete a prize!',
  },
  tambolaRowTop: { mr: 'वरची ओळ', hi: 'ऊपर की लाइन', en: 'Top line' },
  tambolaRowMiddle: { mr: 'मधली ओळ', hi: 'बीच की लाइन', en: 'Middle line' },
  tambolaRowBottom: { mr: 'खालची ओळ', hi: 'नीचे की लाइन', en: 'Bottom line' },
  tambolaMarked: {
    mr: '✂️ कापलेले नंबर: {marked}/15',
    hi: '✂️ कटे हुए नंबर: {marked}/15',
    en: '✂️ Numbers cut: {marked}/15',
  },
  tambolaCalled: { mr: '🎱 नंबर: {numbers}', hi: '🎱 नंबर: {numbers}', en: '🎱 Numbers: {numbers}' },
  tambolaHits: {
    mr: '✅ यातले {count} तुमच्या तिकिटावर!',
    hi: '✅ इनमें से {count} आपके टिकट पर!',
    en: '✅ {count} of these on your ticket!',
  },
  tambolaNoHits: {
    mr: 'यातला एकही तुमच्या तिकिटावर नाही.',
    hi: 'इनमें से कोई भी आपके टिकट पर नहीं।',
    en: 'None of these on your ticket.',
  },
  tambolaClaimAsk: { mr: 'कशाचा दावा करायचा?', hi: 'किसका दावा करना है?', en: 'What do you claim?' },
  tambolaClaimButton: { mr: 'दावे', hi: 'दावे', en: 'Prizes' },
  tambolaClaimOk: {
    mr: '🎉 बरोबर! {claim} पूर्ण! +{points} गुण',
    hi: '🎉 सही! {claim} पूरी! +{points} अंक',
    en: '🎉 Yes! {claim} complete! +{points} points',
  },
  tambolaClaimTooEarly: {
    mr: 'अजून नाही! {claim} पूर्ण झालेली नाही. पुढचे नंबर ऐका 🙂',
    hi: 'अभी नहीं! {claim} पूरी नहीं हुई। अगले नंबर सुनें 🙂',
    en: 'Not yet! {claim} is not complete. Listen to the next numbers 🙂',
  },
  tambolaAlreadyClaimed: {
    mr: '{claim} चा दावा आधीच झाला आहे.',
    hi: '{claim} का दावा पहले ही हो गया है।',
    en: '{claim} was already claimed.',
  },
  tambolaFullHouse: {
    mr: '🏆 फुल हाऊस! अभिनंदन!\nया खेळात {score} गुण. एकूण गुण: {total}',
    hi: '🏆 फुल हाउस! बधाई हो!\nइस खेल में {score} अंक। कुल अंक: {total}',
    en: '🏆 Full House! Congratulations!\n{score} points this game. Total: {total}',
  },
  tambolaAllCalled: {
    mr: 'सगळे ९० नंबर झाले! या खेळात {score} गुण. एकूण गुण: {total} 🌼',
    hi: 'सारे 90 नंबर हो गए! इस खेल में {score} अंक। कुल अंक: {total} 🌼',
    en: 'All 90 numbers are out! {score} points this game. Total: {total} 🌼',
  },
  claimJaldi5: { mr: 'जलदी ५', hi: 'जल्दी 5', en: 'Jaldi Five' },
  claimJaldi5Desc: {
    mr: 'कोणतेही ५ नंबर कापले',
    hi: 'कोई भी 5 नंबर कटे',
    en: 'Any 5 numbers cut',
  },
  claimFull: { mr: 'फुल हाऊस', hi: 'फुल हाउस', en: 'Full House' },
  claimFullDesc: { mr: 'सगळे १५ नंबर कापले', hi: 'सारे 15 नंबर कटे', en: 'All 15 numbers cut' },
  btnNextNumbers: { mr: 'पुढचे नंबर', hi: 'अगले नंबर', en: 'Next numbers' },
  btnClaim: { mr: 'दावा करा', hi: 'दावा करें', en: 'Claim' },
  btnTicket: { mr: 'माझं तिकीट', hi: 'मेरा टिकट', en: 'My ticket' },

  btnReveal: { mr: 'उत्तर सांगा', hi: 'जवाब बताओ', en: 'Show answer' },

  // --- family (Stage 2) ---
  you: { mr: 'तुम्ही', hi: 'आप', en: 'you' },
  pulseTitle: {
    mr: '🌙 आजची मैफल: {elder}',
    hi: '🌙 आज की महफ़िल: {elder}',
    en: "🌙 {elder}'s day on Mehfil",
  },
  pulseOk: { mr: 'सगळं छान', hi: 'सब बढ़िया', en: 'All good' },
  pulseQuiet: {
    mr: 'आज संदेश आला नाही',
    hi: 'आज कोई संदेश नहीं आया',
    en: 'No message today',
  },
  pulseLow: { mr: 'आज थोडं उदास वाटलं', hi: 'आज थोड़े उदास लगे', en: 'Seemed a bit low today' },
  pulseConcern: {
    mr: 'काहीतरी काळजीचं बोलणं झालं, एक फोन करा',
    hi: 'कुछ चिंता की बात हुई, एक फ़ोन कर लें',
    en: 'Mentioned a worry, please give a call',
  },
  pulseSilent: {
    mr: '२ दिवस संदेश नाही, एक फोन करा',
    hi: '2 दिन से संदेश नहीं, एक फ़ोन कर लें',
    en: 'No message for 2 days, please give a call',
  },
  pulseActivity: {
    mr: '💬 {chats} गप्पा · 🎮 {games} खेळ · ⭐ {points} गुण',
    hi: '💬 {chats} बातें · 🎮 {games} खेल · ⭐ {points} अंक',
    en: '💬 {chats} chats · 🎮 {games} games · ⭐ {points} points',
  },
  pulseMood: { mr: '🙂 मूड: {mood}', hi: '🙂 मूड: {mood}', en: '🙂 Mood: {mood}' },
  moodGood: { mr: 'आनंदी', hi: 'खुश', en: 'happy' },
  moodOkay: { mr: 'ठीक', hi: 'ठीक', en: 'okay' },
  moodLow: { mr: 'उदास', hi: 'उदास', en: 'low' },
  pulseNotes: { mr: '📝 {notes}', hi: '📝 {notes}', en: '📝 {notes}' },
  pulseSummary: {
    mr: '{elder} यांचा आजचा दिवस: {status}',
    hi: '{elder} का आज का दिन: {status}',
    en: "{elder}'s day: {status}",
  },
  btnGoodnight: { mr: '💌 शुभ रात्री पाठवा', hi: '💌 शुभ रात्रि भेजें', en: '💌 Send good night' },
  btnReplyTo: { mr: '💌 उत्तर द्या', hi: '💌 जवाब दें', en: '💌 Reply' },
  btnCancel: { mr: 'रद्द करा', hi: 'रद्द करें', en: 'Cancel' },

  relayAsk: {
    mr: '💌 {names} यांच्यासाठी तुमचा संदेश आता लिहा, किंवा व्हॉइस नोट पाठवा. मी तो पोहोचवेन.',
    hi: '💌 {names} के लिए अपना संदेश अभी लिखें, या वॉइस नोट भेजें। संदेश उन तक पहुँचा दिया जाएगा।',
    en: "💌 Type your message for {names} now, or send a voice note. I'll pass it on.",
  },
  relayNoOne: {
    mr: 'कुटुंबातलं अजून कोणी मैफलमध्ये नाही. "कोड" पाठवा आणि तो कोड कुटुंबाला द्या.',
    hi: 'परिवार से अभी कोई महफ़िल में नहीं है। "कोड" भेजें और वह कोड परिवार को दें।',
    en: 'Nobody from your family is on Mehfil yet. Send "code" and share it with them.',
  },
  relayMessage: {
    mr: '💌 {from} यांचा संदेश:\n\n{text}',
    hi: '💌 {from} का संदेश:\n\n{text}',
    en: '💌 A message from {from}:\n\n{text}',
  },
  relaySummary: {
    mr: '{from} यांचा संदेश: {text}',
    hi: '{from} का संदेश: {text}',
    en: 'A message from {from}: {text}',
  },
  relaySent: {
    mr: '✅ {names} यांना संदेश पाठवला.',
    hi: '✅ {names} को संदेश भेज दिया।',
    en: '✅ Sent to {names}.',
  },
  relayMissed: {
    mr: '{names} यांनी एका दिवसात मैफलला संदेश पाठवलेला नाही, त्यामुळे WhatsApp आत्ता संदेश पोहोचवू देत नाही. कृपया त्यांना फोन करा.',
    hi: '{names} ने एक दिन से महफ़िल को संदेश नहीं भेजा, इसलिए WhatsApp अभी संदेश पहुँचाने नहीं देता। कृपया उन्हें फ़ोन करें।',
    en: "{names} hasn't written to Mehfil in the last day, so WhatsApp won't let me pass it on yet. Please give them a call.",
  },
  relayCancelled: {
    mr: 'ठीक आहे, संदेश रद्द केला.',
    hi: 'ठीक है, संदेश रद्द किया।',
    en: 'Okay, message cancelled.',
  },

  questionAsk: {
    mr: '🗣️ या आठवड्याचा प्रश्न:\n\n{question}\n\nउत्तर व्हॉइस नोटमध्ये सांगा किंवा लिहा. तुमचं उत्तर कुटुंबाला पाठवू ❤️',
    hi: '🗣️ इस हफ़्ते का सवाल:\n\n{question}\n\nजवाब वॉइस नोट में बताइए या लिखिए। आपका जवाब परिवार को भेजेंगे ❤️',
    en: "🗣️ This week's question:\n\n{question}\n\nAnswer with a voice note or type it. We'll share your answer with your family ❤️",
  },
  questionForFamily: {
    mr: 'दर रविवारी {elders} यांना एक प्रश्न जातो (उदा. "तुमची पहिली नोकरी कोणती?"). त्यांचं उत्तर, आवाजासकट, इथे तुम्हाला मिळेल.',
    hi: 'हर रविवार {elders} को एक सवाल जाता है (जैसे "आपकी पहली नौकरी कौन सी थी?")। उनका जवाब, आवाज़ के साथ, यहाँ आपको मिलेगा।',
    en: 'Every Sunday {elders} get a question (like "What was your first job?"). Their answer, in their own voice, comes to you here.',
  },
  answerThanks: {
    mr: 'किती छान आठवण! ❤️ तुमचं उत्तर कुटुंबाला पाठवलं.',
    hi: 'कितनी प्यारी याद! ❤️ आपका जवाब परिवार को भेज दिया।',
    en: 'What a lovely memory! ❤️ Your answer has been shared with your family.',
  },
  answerThanksAlone: {
    mr: 'किती छान आठवण! ❤️ ती जपून ठेवली आहे. कुटुंब मैफलमध्ये आलं की त्यांनाही अशा आठवणी मिळतील.',
    hi: 'कितनी प्यारी याद! ❤️ इसे सँभालकर रखा है। परिवार महफ़िल में आएगा तो उन्हें भी ऐसी यादें मिलेंगी।',
    en: 'What a lovely memory! ❤️ It is saved. When your family joins Mehfil, they will get memories like this.',
  },
  storyShared: {
    mr: '🗣️ {elder} यांची आठवण\n\nप्रश्न: {question}\n\n{answer}',
    hi: '🗣️ {elder} की याद\n\nसवाल: {question}\n\n{answer}',
    en: '🗣️ A memory from {elder}\n\nQuestion: {question}\n\n{answer}',
  },
  storySummary: {
    mr: '{elder} यांनी एक आठवण सांगितली आहे. ऐकण्यासाठी उत्तर द्या.',
    hi: '{elder} ने एक याद सुनाई है। सुनने के लिए जवाब दें।',
    en: '{elder} shared a memory. Reply to hear it.',
  },

  leaderboardTitle: {
    mr: '🏆 या आठवड्याचे गुण',
    hi: '🏆 इस हफ़्ते के अंक',
    en: "🏆 This week's points",
  },
  leaderboardEmpty: {
    mr: 'या आठवड्यात अजून कोणी खेळलं नाही. चला, एक कोडं सोडवूया! "कोडे" पाठवा.',
    hi: 'इस हफ़्ते अभी तक किसी ने नहीं खेला। चलिए, एक पहेली हो जाए! "पहेली" भेजें।',
    en: 'Nobody has played this week yet. Send "riddle" to start!',
  },

  sosAlert: {
    mr: '🚨 {name} यांनी मैफलवर मदत मागितली आहे. कृपया लगेच फोन करा: {phone}',
    hi: '🚨 {name} ने महफ़िल पर मदद माँगी है। कृपया तुरंत फ़ोन करें: {phone}',
    en: '🚨 {name} asked for help on Mehfil. Please call them now: {phone}',
  },
  sosSent: {
    mr: '🚨 कुटुंबातल्या {count} जणांना लगेच कळवलं आहे. खूप गरज असेल तर 112 ला फोन करा.',
    hi: '🚨 परिवार के {count} लोगों को तुरंत खबर कर दी है। बहुत ज़रूरत हो तो 112 पर फ़ोन करें।',
    en: '🚨 I have alerted {count} people in your family. If it is serious, call 112 now.',
  },
  sosNotReached: {
    mr: '🚨 कुटुंबाला आत्ता संदेश पोहोचवता आला नाही. कृपया 112 ला किंवा घरच्यांना थेट फोन करा.',
    hi: '🚨 परिवार तक अभी संदेश नहीं पहुँच पाया। कृपया 112 पर या घरवालों को सीधे फ़ोन करें।',
    en: "🚨 I couldn't reach your family just now. Please call 112 or your family directly.",
  },
  sosNoFamily: {
    mr: '🚨 कृपया लगेच 112 ला फोन करा. (कुटुंबाला जोडलं तर पुढच्या वेळी त्यांनाही कळवेन.)',
    hi: '🚨 कृपया तुरंत 112 पर फ़ोन करें। (परिवार को जोड़ेंगे तो अगली बार उन्हें भी खबर दी जाएगी।)',
    en: '🚨 Please call 112 right away. (Add your family, and next time I will alert them too.)',
  },

  // --- family, part B: birthdays, quiet days, riddle of the day, ukhane votes, family Tambola ---
  menuBirthday: { mr: '🎂 वाढदिवस', hi: '🎂 जन्मदिन', en: '🎂 Birthday' },
  menuBirthdayDesc: {
    mr: 'वाढदिवस सांगा, कुटुंबाला आठवण करून देऊ',
    hi: 'जन्मदिन बताएँ, परिवार को याद दिलाएँगे',
    en: 'Save a birthday; we remind the family',
  },
  birthdayWhose: {
    mr: '🎂 कोणाचा वाढदिवस सांगायचा आहे?',
    hi: '🎂 किसका जन्मदिन बताना है?',
    en: '🎂 Whose birthday would you like to save?',
  },
  btnMine: { mr: 'माझा', hi: 'मेरा', en: 'Mine' },
  birthdayAsk: {
    mr: '🎂 तुमचा वाढदिवस कधी असतो? दिवस आणि महिना पाठवा, उदा. 15/8 किंवा 15 ऑगस्ट.',
    hi: '🎂 आपका जन्मदिन कब आता है? दिन और महीना भेजें, जैसे 15/8 या 15 अगस्त।',
    en: '🎂 When is your birthday? Send the day and month, e.g. 15/8 or 15 August.',
  },
  birthdayAskFor: {
    mr: '🎂 {name} यांचा वाढदिवस कधी असतो? दिवस आणि महिना पाठवा, उदा. 15/8 किंवा 15 ऑगस्ट.',
    hi: '🎂 {name} का जन्मदिन कब आता है? दिन और महीना भेजें, जैसे 15/8 या 15 अगस्त।',
    en: "🎂 When is {name}'s birthday? Send the day and month, e.g. 15/8 or 15 August.",
  },
  birthdayTryAgain: {
    mr: 'माफ करा, तारीख समजली नाही. कृपया अशी पाठवा: 15/8 (दिवस/महिना).',
    hi: 'माफ़ कीजिए, तारीख़ समझ नहीं आई। कृपया ऐसे भेजें: 15/8 (दिन/महीना)।',
    en: "Sorry, I couldn't read that date. Please send it like 15/8 (day/month).",
  },
  birthdaySaved: {
    mr: '🎂 नोंदवलं: {date}. दरवर्षी कुटुंबाला आठवण करून देईन!',
    hi: '🎂 सहेज लिया: {date}। हर साल परिवार को याद दिलाऊँगा!',
    en: '🎂 Saved: {date}. I will remind the family every year!',
  },
  birthdaySavedFor: {
    mr: '🎂 {name} यांचा वाढदिवस नोंदवला: {date}. त्या दिवशी सगळ्यांना आठवण करून देईन.',
    hi: '🎂 {name} का जन्मदिन सहेज लिया: {date}। उस दिन सबको याद दिलाऊँगा।',
    en: "🎂 Saved {name}'s birthday: {date}. I will remind everyone on the day.",
  },
  birthdayCancelled: {
    mr: 'ठीक आहे, नंतर कधीही "वाढदिवस" पाठवा.',
    hi: 'ठीक है, बाद में कभी भी "जन्मदिन" भेजें।',
    en: 'Okay. Send "birthday" any time later.',
  },
  birthdayWish: {
    mr: '🎂 {name}, वाढदिवसाच्या हार्दिक शुभेच्छा! 🌼 तुमचं पुढचं वर्ष आनंदाचं आणि आरोग्याचं जावो.',
    hi: '🎂 {name}, जन्मदिन की हार्दिक शुभकामनाएँ! 🌼 आपका आने वाला साल ख़ुशियों और अच्छी सेहत से भरा रहे।',
    en: '🎂 Happy birthday, {name}! 🌼 Wishing you a year full of joy and good health.',
  },
  birthdayToday: {
    mr: '🎂 आज {name} यांचा वाढदिवस आहे! शुभेच्छा पाठवा 💌',
    hi: '🎂 आज {name} का जन्मदिन है! बधाई भेजें 💌',
    en: "🎂 Today is {name}'s birthday! Send a wish 💌",
  },
  birthdayTomorrow: {
    mr: '🎂 उद्या {name} यांचा वाढदिवस आहे! सगळ्यात आधी शुभेच्छा तुम्हीच द्या 😊',
    hi: '🎂 कल {name} का जन्मदिन है! सबसे पहले बधाई आप ही दीजिए 😊',
    en: "🎂 Tomorrow is {name}'s birthday! Be the very first to wish them 😊",
  },
  btnWish: { mr: '🎂 शुभेच्छा पाठवा', hi: '🎂 बधाई भेजें', en: '🎂 Send a wish' },

  inactiveAlert: {
    mr: '🔔 {name} यांचा {days} दिवसांपासून मैफलवर संदेश नाही. कृपया एक फोन करा: {phone}',
    hi: '🔔 {name} का {days} दिन से महफ़िल पर कोई संदेश नहीं आया। कृपया एक फ़ोन कर लें: {phone}',
    en: "🔔 {name} hasn't written on Mehfil for {days} days. Please give them a call: {phone}",
  },
  inactiveAlertWeek: {
    mr: '🔔 {name} यांचा {days} दिवसांपासून मैफलवर संदेश नाही. कृपया आजच त्यांची चौकशी करा: {phone}',
    hi: '🔔 {name} का {days} दिन से महफ़िल पर कोई संदेश नहीं आया। कृपया आज ही उनका हालचाल लें: {phone}',
    en: '🔔 It has been {days} days since {name} wrote on Mehfil. Please check on them today: {phone}',
  },
  inactiveBack: {
    mr: '🙂 {name} पुन्हा मैफलवर आले आहेत.',
    hi: '🙂 {name} फिर से महफ़िल पर आ गए हैं।',
    en: '🙂 {name} is back on Mehfil.',
  },

  dailyRiddle: {
    mr: '🌞 आजचं कोडं! (सगळ्या कुटुंबाला हेच कोडं, बघूया कोण आधी सोडवतं)\n\n{question}\n\nउत्तर लिहा किंवा बोलून पाठवा 🎤',
    hi: '🌞 आज की पहेली! (पूरे परिवार को यही पहेली, देखें कौन पहले सुलझाता है)\n\n{question}\n\nजवाब लिखें या बोलकर भेजें 🎤',
    en: "🌞 Today's riddle! (The whole family gets the same one: who will solve it first?)\n\n{question}\n\nType or say your answer 🎤",
  },

  ukhaneFamilyNote: {
    mr: '👪 तुमचा उखाणा कुटुंबालाही ऐकवू, ते त्याला ⭐ देतील!',
    hi: '👪 आपका उखाणा परिवार को भी सुनाएँगे, वे उसे ⭐ देंगे!',
    en: '👪 Your family will hear your ukhana too, and give it ⭐ stars!',
  },
  ukhaneShared: {
    mr: '🗳️ कुटुंबाला पाठवला आहे. बघूया किती ⭐ मिळतात!',
    hi: '🗳️ परिवार को भेज दिया है। देखते हैं कितने ⭐ मिलते हैं!',
    en: '🗳️ Shared with your family. Let us see how many ⭐ it gets!',
  },
  ukhanaForVote: {
    mr: '💍 {name} यांचा उखाणा:\n\n"{text}"\n\nकिती ⭐ द्याल?',
    hi: '💍 {name} का उखाणा:\n\n"{text}"\n\nकितने ⭐ देंगे?',
    en: '💍 {name}\'s ukhana:\n\n"{text}"\n\nHow many ⭐ will you give?',
  },
  ukhanaForVoteSummary: {
    mr: '{name} यांचा उखाणा: {text}',
    hi: '{name} का उखाणा: {text}',
    en: "{name}'s ukhana: {text}",
  },
  voteThanks: {
    mr: 'धन्यवाद! तुम्ही {name} यांच्या उखाण्याला {stars} दिले.',
    hi: 'धन्यवाद! आपने {name} के उखाणे को {stars} दिए।',
    en: "Thank you! You gave {name}'s ukhana {stars}.",
  },
  voteOwn: {
    mr: 'हा तर तुमचाच उखाणा आहे 🙂 कुटुंब त्याला ⭐ देईल.',
    hi: 'यह तो आपका ही उखाणा है 🙂 परिवार इसे ⭐ देगा।',
    en: 'That is your own ukhana 🙂 Your family will give it stars.',
  },
  voteReceived: {
    mr: '🎉 {name} यांनी तुमच्या उखाण्याला {stars} दिले!',
    hi: '🎉 {name} ने आपके उखाणे को {stars} दिए!',
    en: '🎉 {name} gave your ukhana {stars}!',
  },
  ukhanaWinner: {
    mr: '🏆 या आठवड्याचा सर्वोत्तम उखाणा: {name} (⭐ {stars})\n\n"{text}"',
    hi: '🏆 इस हफ़्ते का सबसे अच्छा उखाणा: {name} (⭐ {stars})\n\n"{text}"',
    en: '🏆 Best ukhana of the week: {name} (⭐ {stars})\n\n"{text}"',
  },
  ukhanaWinnerSummary: {
    mr: 'या आठवड्याचा सर्वोत्तम उखाणा: {name} (⭐ {stars})',
    hi: 'इस हफ़्ते का सबसे अच्छा उखाणा: {name} (⭐ {stars})',
    en: 'Best ukhana of the week: {name} (⭐ {stars})',
  },

  ftChoose: {
    mr: '🎱 तंबोला एकट्याने खेळायचा की कुटुंबासोबत? कुटुंबासोबत खेळलात तर सगळ्यांना तिकीट मिळेल आणि नंबर तुम्ही पुकाराल.',
    hi: '🎱 तंबोला अकेले खेलना है या परिवार के साथ? परिवार के साथ खेलें तो सबको टिकट मिलेगा और नंबर आप बुलाएँगे।',
    en: '🎱 Play Tambola alone, or with the family? With family, everyone gets a ticket and you call the numbers.',
  },
  btnPlayAlone: { mr: 'एकट्याने खेळा', hi: 'अकेले खेलें', en: 'Play alone' },
  btnPlayFamily: { mr: 'कुटुंबासोबत', hi: 'परिवार के साथ', en: 'With family' },
  btnJoin: { mr: 'खेळात सामील व्हा', hi: 'खेल में शामिल हों', en: 'Join the game' },
  ftJoinOrAlone: {
    mr: '🎱 {host} यांनी कुटुंबाचा तंबोला सुरू केला आहे! सामील होणार?',
    hi: '🎱 {host} ने परिवार का तंबोला शुरू किया है! शामिल होंगे?',
    en: '🎱 {host} has started a family Tambola! Join in?',
  },
  ftInvite: {
    mr: '🎱 {host} यांनी कुटुंबाचा तंबोला सुरू केला आहे! तिकीट घेण्यासाठी खालचं बटण दाबा.',
    hi: '🎱 {host} ने परिवार का तंबोला शुरू किया है! टिकट लेने के लिए नीचे का बटन दबाएँ।',
    en: '🎱 {host} has started a family Tambola! Tap below to get your ticket.',
  },
  ftInviteSummary: {
    mr: '{host} यांनी कुटुंबाचा तंबोला सुरू केला आहे. खेळायला "तंबोला" पाठवा!',
    hi: '{host} ने परिवार का तंबोला शुरू किया है। खेलने के लिए "तंबोला" भेजें!',
    en: '{host} started a family Tambola. Send "Tambola" to join!',
  },
  ftCreated: {
    mr: '🎱 कुटुंबाचा तंबोला तयार! बोलावलं: {names}\n\nतुमचं तिकीट:\n{ticket}\n\nसगळे आले की "पुढचे नंबर" दाबून सुरू करा.',
    hi: '🎱 परिवार का तंबोला तैयार! बुलाया: {names}\n\nआपका टिकट:\n{ticket}\n\nसब आ जाएँ तो "अगले नंबर" दबाकर शुरू करें।',
    en: '🎱 Family Tambola is ready! Invited: {names}\n\nYour ticket:\n{ticket}\n\nWhen everyone has joined, tap "Next numbers" to start.',
  },
  ftCreatedNoOne: {
    mr: '🎱 कुटुंबाचा तंबोला तयार! आत्ता कोणालाच निरोप पोहोचला नाही; त्यांनी "तंबोला" पाठवलं की ते सामील होतील.\n\nतुमचं तिकीट:\n{ticket}',
    hi: '🎱 परिवार का तंबोला तैयार! अभी किसी तक संदेश नहीं पहुँचा; वे "तंबोला" भेजेंगे तो शामिल हो जाएँगे।\n\nआपका टिकट:\n{ticket}',
    en: '🎱 Family Tambola is ready! Nobody could be reached just now; they can join by sending "Tambola".\n\nYour ticket:\n{ticket}',
  },
  ftJoined: {
    mr: '🎱 तुम्ही खेळात आलात! नंबर {host} पुकारतील.\n\nतुमचं तिकीट:\n{ticket}',
    hi: '🎱 आप खेल में आ गए! नंबर {host} बुलाएँगे।\n\nआपका टिकट:\n{ticket}',
    en: "🎱 You're in! {host} will call the numbers.\n\nYour ticket:\n{ticket}",
  },
  ftPlayerJoined: {
    mr: '👋 {name} खेळात आले. एकूण खेळाडू: {count}',
    hi: '👋 {name} खेल में आ गए। कुल खिलाड़ी: {count}',
    en: '👋 {name} joined the game. Players: {count}',
  },
  ftFull: {
    mr: 'हा खेळ भरला आहे (१० खेळाडू). या वेळी एकट्याने खेळूया?',
    hi: 'यह खेल भर गया है (10 खिलाड़ी)। इस बार अकेले खेलें?',
    en: 'This game is full (10 players). Play alone this time?',
  },
  ftOnlyHost: {
    mr: 'नंबर {host} पुकारतात. पुढच्या नंबरची वाट पाहा, किंवा दावा करा!',
    hi: 'नंबर {host} बुलाते हैं। अगले नंबरों का इंतज़ार करें, या दावा करें!',
    en: '{host} calls the numbers. Wait for the next ones, or claim a prize!',
  },
  ftWinner: {
    mr: '🏆 {name} यांनी {claim} जिंकलं! (+{points} गुण)',
    hi: '🏆 {name} ने {claim} जीता! (+{points} अंक)',
    en: '🏆 {name} won {claim}! (+{points} points)',
  },
  ftAlreadyWon: {
    mr: '{claim} आधीच {name} यांनी जिंकलं आहे. बाकीच्यांसाठी खेळत राहा!',
    hi: '{claim} पहले ही {name} जीत चुके हैं। बाकी इनामों के लिए खेलते रहें!',
    en: '{name} has already won {claim}. Keep going for the others!',
  },
  ftOver: {
    mr: '🎱 कुटुंबाचा तंबोला संपला!',
    hi: '🎱 परिवार का तंबोला ख़त्म!',
    en: '🎱 Family Tambola is over!',
  },
  ftNoWinners: {
    mr: 'या वेळी कोणी बक्षीस जिंकलं नाही.',
    hi: 'इस बार किसी ने इनाम नहीं जीता।',
    en: 'Nobody won a prize this time.',
  },
  ftEnded: {
    mr: 'तो कुटुंबाचा खेळ संपला आहे. नवा खेळ सुरू करायला "तंबोला" पाठवा.',
    hi: 'वह परिवार का खेल ख़त्म हो गया है। नया खेल शुरू करने के लिए "तंबोला" भेजें।',
    en: 'That family game has finished. Send "Tambola" to start a new one.',
  },
  ftLeft: {
    mr: 'तुम्ही खेळातून बाहेर पडलात. जिंकलेले गुण तुमच्याकडेच राहतील.',
    hi: 'आप खेल से बाहर हो गए। जीते हुए अंक आपके ही रहेंगे।',
    en: 'You left the game. The points you won are yours to keep.',
  },
  ftEndRow: { mr: '⏹️ सगळ्यांसाठी खेळ संपवा', hi: '⏹️ सबके लिए खेल ख़त्म', en: '⏹️ End game for all' },
  ftLeaveRow: { mr: '🚪 खेळातून बाहेर पडा', hi: '🚪 खेल छोड़ें', en: '🚪 Leave the game' },

  // --- voice and heritage (Stage 4) ---
  menuVoice: { mr: '🎙️ आवाज', hi: '🎙️ आवाज़', en: '🎙️ Voice corner' },
  menuVoiceDesc: {
    mr: 'ओवी, अभंग, गोष्टी, रेसिपी, आठवणी',
    hi: 'ओवी, अभंग, कहानियाँ, रेसिपी, यादें',
    en: 'Songs, stories, recipes, memories',
  },
  voiceMenuBody: {
    mr: '🎙️ तुमचा आवाज, तुमच्या कुटुंबासाठी कायमचा. काय करूया?',
    hi: '🎙️ आपकी आवाज़, आपके परिवार के लिए हमेशा के लिए। क्या करें?',
    en: '🎙️ Your voice, kept for your family forever. What shall we do?',
  },
  menuOvi: { mr: '🌾 ओवी गा', hi: '🌾 ओवी गाइए', en: '🌾 Sing an Ovi' },
  menuAbhang: { mr: '🙏 अभंग गा', hi: '🙏 अभंग/भजन गाइए', en: '🙏 Sing an Abhang' },
  menuKatha: { mr: '📖 गोष्ट सांगा', hi: '📖 कहानी सुनाइए', en: '📖 Tell a story' },
  menuKavita: { mr: '✍️ कविता', hi: '✍️ कविता', en: '✍️ A poem' },
  menuRecipe: { mr: '🍲 आजीची रसोई', hi: '🍲 दादी की रसोई', en: "🍲 Aaji's kitchen" },
  menuAsk: { mr: '🙋 आजी-आजोबांना विचारा', hi: '🙋 दादा-दादी से पूछें', en: '🙋 Ask Aaji / Ajoba' },
  menuAskElder: { mr: '🙋 तुम्हाला प्रश्न', hi: '🙋 आपके लिए सवाल', en: '🙋 Questions for you' },
  menuCapsule: { mr: '⏳ टाइम कॅप्सूल', hi: '⏳ टाइम कैप्सूल', en: '⏳ Time capsule' },
  menuTreasure: { mr: '🧰 कुटुंबाचा खजिना', hi: '🧰 परिवार का खज़ाना', en: '🧰 Family treasure' },
  draftCancelled: {
    mr: 'ठीक आहे, रद्द केलं.',
    hi: 'ठीक है, रद्द कर दिया।',
    en: 'Okay, cancelled.',
  },
  btnHeart: { mr: '❤️ आवडलं', hi: '❤️ पसंद आया', en: '❤️ Loved it' },
  kindOvi: { mr: 'ओवी', hi: 'ओवी', en: 'Ovi' },
  kindAbhang: { mr: 'अभंग', hi: 'अभंग', en: 'Abhang' },
  kindStory: { mr: 'गोष्ट', hi: 'कहानी', en: 'Story' },
  kindPoem: { mr: 'कविता', hi: 'कविता', en: 'Poem' },
  kindRecipe: { mr: 'रेसिपी', hi: 'रेसिपी', en: 'Recipe' },
  kindAdvice: { mr: 'सल्ला', hi: 'सलाह', en: 'Advice' },
  keepsakeShow: {
    mr: '{icon} {name} यांची {kind}: {title}\n\n{text}',
    hi: '{icon} {name} की {kind}: {title}\n\n{text}',
    en: "{icon} {name}'s {kind}: {title}\n\n{text}",
  },
  keepsakeSummary: {
    mr: '{name} यांनी {kind} पाठवली आहे: {title}. ऐकायला उत्तर द्या.',
    hi: '{name} ने {kind} भेजी है: {title}। सुनने के लिए जवाब दें।',
    en: '{name} shared a {kind}: {title}. Reply to hear it.',
  },
  treasureEmpty: {
    mr: '🧰 खजिना अजून रिकामा आहे. "ओवी", "गोष्ट" किंवा "रेसिपी" पाठवून पहिली आठवण जपूया!',
    hi: '🧰 खज़ाना अभी खाली है। "कहानी" या "रेसिपी" भेजकर पहली याद सहेजें!',
    en: '🧰 The treasure is empty so far. Send "story" or "recipe" to keep the first memory!',
  },
  treasureBody: {
    mr: '🧰 कुटुंबाचा खजिना: पुन्हा ऐकण्यासाठी एक निवडा.',
    hi: '🧰 परिवार का खज़ाना: फिर से सुनने के लिए एक चुनें।',
    en: '🧰 Family treasure: pick one to hear it again.',
  },
  treasureButton: { mr: 'खजिना', hi: 'खज़ाना', en: 'Treasure' },
  heartOwn: {
    mr: 'हे तर तुमचंच आहे 🙂 कुटुंबाला आवडलं की तुम्हाला कळवू.',
    hi: 'यह तो आपका ही है 🙂 परिवार को पसंद आएगा तो आपको बताएँगे।',
    en: 'That one is yours 🙂 We will tell you when the family loves it.',
  },
  heartReceived: {
    mr: '❤️ {name} यांना तुमची {kind} खूप आवडली: {title}',
    hi: '❤️ {name} को आपकी {kind} बहुत पसंद आई: {title}',
    en: '❤️ {name} loved your {kind}: {title}',
  },
  heartSent: {
    mr: '❤️ {name} यांना कळवलं!',
    hi: '❤️ {name} को बता दिया!',
    en: '❤️ {name} will know!',
  },

  heritageAskOvi: {
    mr: '🌾 जात्यावरची एखादी ओवी आठवते? व्हॉइस नोटमध्ये गाऊन पाठवा 🎤 (किंवा शब्द लिहा). ती कुटुंबाच्या खजिन्यात कायमची राहील.',
    hi: '🌾 चक्की पर गाई जाने वाली कोई ओवी या लोकगीत याद है? वॉइस नोट में गाकर भेजें 🎤 (या शब्द लिखें)। यह परिवार के खज़ाने में हमेशा रहेगा।',
    en: '🌾 Do you remember an Ovi, a grinding-stone song, or any folk song? Sing it in a voice note 🎤 (or type the words). It stays in the family treasure forever.',
  },
  heritageAskAbhang: {
    mr: '🙏 तुमचा आवडता अभंग गाऊन पाठवा 🎤 (किंवा शब्द लिहा).',
    hi: '🙏 अपना पसंदीदा अभंग या भजन गाकर भेजें 🎤 (या शब्द लिखें)।',
    en: '🙏 Sing your favourite Abhang or bhajan in a voice note 🎤 (or type the words).',
  },
  heritageAskStory: {
    mr: '📖 एखादी गोष्ट सांगा: गावाकडची, लहानपणीची, किंवा आजीने सांगितलेली. व्हॉइस नोटमध्ये बोला 🎤',
    hi: '📖 कोई कहानी सुनाइए: गाँव की, बचपन की, या जो आपकी दादी सुनाती थीं। वॉइस नोट में बोलिए 🎤',
    en: '📖 Tell us a story: from your village, your childhood, or one your grandmother told. Speak it in a voice note 🎤',
  },
  heritageAskPoem: {
    mr: '✍️ आवडती कविता (बहिणाबाई, कुसुमाग्रज, किंवा तुमची स्वतःची) म्हणून दाखवा 🎤 किंवा लिहा.',
    hi: '✍️ अपनी पसंदीदा कविता (या अपनी लिखी हुई) सुनाइए 🎤 या लिखिए।',
    en: '✍️ Recite a favourite poem (or one of your own) in a voice note 🎤, or type it.',
  },
  heritageShared: {
    mr: '🌼 सुंदर! तुमची {kind} खजिन्यात जपली आणि कुटुंबाला पाठवली.',
    hi: '🌼 बहुत सुंदर! आपकी {kind} खज़ाने में सहेज ली और परिवार को भेज दी।',
    en: '🌼 Beautiful! Your {kind} is kept in the treasure and shared with your family.',
  },
  heritageSaved: {
    mr: '🌼 सुंदर! तुमची {kind} खजिन्यात जपली आहे. कुटुंब मैफलवर आलं की त्यांनाही ऐकता येईल.',
    hi: '🌼 बहुत सुंदर! आपकी {kind} खज़ाने में सहेज ली है। परिवार महफ़िल पर आएगा तो वे भी सुन सकेंगे।',
    en: '🌼 Beautiful! Your {kind} is kept in the treasure. Your family can hear it once they join Mehfil.',
  },

  recipeAskDish: {
    mr: '🍲 आजीची रसोई! कोणता पदार्थ शिकवणार? नाव सांगा (उदा. पुरणपोळी).',
    hi: '🍲 दादी की रसोई! कौन-सा व्यंजन सिखाएँगी? नाम बताइए (जैसे पूरनपोली)।',
    en: "🍲 Aaji's kitchen! Which dish will you teach? Tell us its name (e.g. puran poli).",
  },
  recipeAskHow: {
    mr: '😋 {dish}! आता कसं बनवायचं ते सांगा: साहित्य आणि कृती. व्हॉइस नोट सगळ्यात छान 🎤',
    hi: '😋 {dish}! अब बताइए कैसे बनाते हैं: सामग्री और विधि। वॉइस नोट सबसे अच्छा 🎤',
    en: '😋 {dish}! Now tell us how to make it: what goes in, and how. A voice note is best 🎤',
  },
  btnCooked: { mr: '👩‍🍳 मी बनवलं!', hi: '👩‍🍳 मैंने बनाया!', en: '👩‍🍳 I cooked it!' },
  recipeShared: {
    mr: '🍲 {dish} ची रेसिपी खजिन्यात जपली आणि कुटुंबाला पाठवली. कोणी बनवलं की तुम्हाला फोटो येईल!',
    hi: '🍲 {dish} की रेसिपी खज़ाने में सहेज ली और परिवार को भेज दी। कोई बनाएगा तो आपको फ़ोटो आएगी!',
    en: '🍲 Your {dish} recipe is kept in the treasure and shared. When someone cooks it, you will get a photo!',
  },
  recipeSaved: {
    mr: '🍲 {dish} ची रेसिपी खजिन्यात जपली आहे.',
    hi: '🍲 {dish} की रेसिपी खज़ाने में सहेज ली है।',
    en: '🍲 Your {dish} recipe is kept in the treasure.',
  },
  cookOwn: {
    mr: 'ही तर तुमचीच रेसिपी आहे 🙂',
    hi: 'यह तो आपकी ही रेसिपी है 🙂',
    en: 'That is your own recipe 🙂',
  },
  cookAskPhoto: {
    mr: '👩‍🍳 वा! तुमच्या {dish} चा फोटो पाठवा (किंवा कसं झालं ते सांगा). {name} यांना पाठवू, आणि त्या गुण देतील!',
    hi: '👩‍🍳 वाह! अपने {dish} की फ़ोटो भेजें (या बताएँ कैसा बना)। {name} को भेजेंगे, और वे अंक देंगी!',
    en: '👩‍🍳 Wonderful! Send a photo of your {dish} (or tell us how it went). We will send it to {name}, who will rate it!',
  },
  cookedReport: {
    mr: '👩‍🍳 {name} यांनी तुमच्या रेसिपीने {dish} बनवलं! कसं झालंय? गुण द्या:\n\n{text}',
    hi: '👩‍🍳 {name} ने आपकी रेसिपी से {dish} बनाया! कैसा बना है? अंक दीजिए:\n\n{text}',
    en: '👩‍🍳 {name} cooked {dish} from your recipe! How does it look? Give it stars:\n\n{text}',
  },
  cookedSummary: {
    mr: '{name} यांनी तुमच्या रेसिपीने {dish} बनवलं! पाहायला उत्तर द्या.',
    hi: '{name} ने आपकी रेसिपी से {dish} बनाया! देखने के लिए जवाब दें।',
    en: '{name} cooked {dish} from your recipe! Reply to see it.',
  },
  cookSent: {
    mr: '📸 {name} यांना पाठवलं! त्यांनी गुण दिले की तुम्हाला कळवू.',
    hi: '📸 {name} को भेज दिया! वे अंक देंगी तो आपको बताएँगे।',
    en: '📸 Sent to {name}! We will tell you their rating.',
  },
  cookRated: {
    mr: '🎉 {name} यांनी तुमच्या {dish} ला {stars} दिले!',
    hi: '🎉 {name} ने आपके {dish} को {stars} दिए!',
    en: '🎉 {name} gave your {dish} {stars}!',
  },
  rateThanks: {
    mr: 'धन्यवाद! {name} यांना कळवलं 🌼',
    hi: 'धन्यवाद! {name} को बता दिया 🌼',
    en: 'Thank you! {name} will hear it 🌼',
  },

  askWhom: {
    mr: '🙋 कोणाला विचारायचं आहे?',
    hi: '🙋 किससे पूछना है?',
    en: '🙋 Whom would you like to ask?',
  },
  askWhat: {
    mr: '🙋 {name} यांना काय विचारायचं आहे? सल्ला, आठवण, काहीही. लिहा किंवा बोलून पाठवा. त्यांचं उत्तर कुटुंबाच्या खजिन्यात जपलं जाईल.',
    hi: '🙋 {name} से क्या पूछना है? सलाह, कोई याद, कुछ भी। लिखें या बोलकर भेजें। उनका जवाब परिवार के खज़ाने में सहेजा जाएगा।',
    en: '🙋 What would you like to ask {name}? Advice, a memory, anything. Type it or say it. Their answer will be kept in the family treasure.',
  },
  askNoElder: {
    mr: 'कुटुंबात अजून आजी-आजोबा नाहीत. "जोडा" पाठवून त्यांना जोडा.',
    hi: 'परिवार में अभी कोई बुज़ुर्ग नहीं हैं। "जोड़ें" भेजकर उन्हें जोड़िए।',
    en: 'There is no elder in your family yet. Send "add" to add a parent.',
  },
  askForElder: {
    mr: '🙋 कुटुंबातले लोक तुम्हाला सल्ला विचारू शकतात. प्रश्न आला की इथे कळवू, आणि तुम्ही बोलून उत्तर द्या.',
    hi: '🙋 परिवार वाले आपसे सलाह माँग सकते हैं। सवाल आएगा तो यहीं बताएँगे, और आप बोलकर जवाब दीजिए।',
    en: '🙋 Your family can ask you for advice. When a question comes, you will get it here, and can answer by voice.',
  },
  askWaiting: {
    mr: '🙋 तुमच्यासाठी {count} प्रश्न वाट पाहत आहेत. उत्तर द्यायला एक निवडा.',
    hi: '🙋 आपके लिए {count} सवाल इंतज़ार कर रहे हैं। जवाब देने के लिए एक चुनें।',
    en: '🙋 {count} questions are waiting for you. Pick one to answer.',
  },
  btnAnswer: { mr: '🎤 उत्तर द्या', hi: '🎤 जवाब दें', en: '🎤 Answer' },
  askReceived: {
    mr: '🙋 {name} यांचा तुम्हाला प्रश्न:\n\n"{question}"\n\nबटण दाबा आणि बोलून उत्तर द्या 🎤',
    hi: '🙋 {name} का आपसे सवाल:\n\n"{question}"\n\nबटन दबाइए और बोलकर जवाब दीजिए 🎤',
    en: '🙋 {name} asks you:\n\n"{question}"\n\nTap the button and answer by voice 🎤',
  },
  askSummary: {
    mr: '{name} यांचा तुम्हाला प्रश्न: {question}',
    hi: '{name} का आपसे सवाल: {question}',
    en: '{name} asks you: {question}',
  },
  askSent: {
    mr: '✅ {name} यांना विचारलं! त्यांचं उत्तर इथेच येईल.',
    hi: '✅ {name} से पूछ लिया! उनका जवाब यहीं आएगा।',
    en: '✅ Asked {name}! Their answer will come here.',
  },
  askQueued: {
    mr: '✅ प्रश्न जपला. {name} पुढच्या वेळी मैफलवर आले की त्यांना दिसेल.',
    hi: '✅ सवाल सहेज लिया। {name} अगली बार महफ़िल पर आएँगे तो उन्हें दिखेगा।',
    en: '✅ Question saved. {name} will see it the next time they use Mehfil.',
  },
  answerAlready: {
    mr: 'या प्रश्नाचं उत्तर आधीच दिलं आहे 🙂',
    hi: 'इस सवाल का जवाब पहले ही दे दिया है 🙂',
    en: 'This question has already been answered 🙂',
  },
  answerGo: {
    mr: '🎤 {name} यांनी विचारलं: "{question}"\n\nआता तुमचं उत्तर बोलून पाठवा (किंवा लिहा).',
    hi: '🎤 {name} ने पूछा: "{question}"\n\nअब अपना जवाब बोलकर भेजिए (या लिखिए)।',
    en: '🎤 {name} asked: "{question}"\n\nNow send your answer as a voice note (or type it).',
  },
  answerReceived: {
    mr: '💬 {name} यांचं उत्तर, तुमच्या प्रश्नावर "{question}":\n\n{answer}',
    hi: '💬 {name} का जवाब, आपके सवाल "{question}" पर:\n\n{answer}',
    en: '💬 {name}\'s answer to "{question}":\n\n{answer}',
  },
  answerSummary: {
    mr: '{name} यांनी तुमच्या प्रश्नाचं उत्तर दिलं आहे. ऐकायला उत्तर द्या.',
    hi: '{name} ने आपके सवाल का जवाब दिया है। सुनने के लिए जवाब दें।',
    en: '{name} answered your question. Reply to hear it.',
  },
  answerThanksElder: {
    mr: '🌼 धन्यवाद! तुमचं उत्तर {name} यांना पाठवलं आणि खजिन्यात जपलं.',
    hi: '🌼 धन्यवाद! आपका जवाब {name} को भेज दिया और खज़ाने में सहेज लिया।',
    en: '🌼 Thank you! Your answer went to {name} and is kept in the treasure.',
  },

  capsuleNoFamily: {
    mr: 'टाइम कॅप्सूलसाठी कुटुंबातलं कोणीतरी मैफलवर हवं. "कोड" पाठवून कुटुंबाला बोलवा.',
    hi: 'टाइम कैप्सूल के लिए परिवार का कोई सदस्य महफ़िल पर होना चाहिए। "कोड" भेजकर परिवार को बुलाइए।',
    en: 'A time capsule needs someone from your family on Mehfil. Send "code" to invite them.',
  },
  capsuleWho: {
    mr: '⏳ टाइम कॅप्सूल: आज एक संदेश रेकॉर्ड करा, तो ठरलेल्या दिवशी उघडेल. कोणासाठी?',
    hi: '⏳ टाइम कैप्सूल: आज एक संदेश रिकॉर्ड करें, वह तय दिन पर खुलेगा। किसके लिए?',
    en: '⏳ Time capsule: record a message today, and it opens on the day you choose. Who is it for?',
  },
  capsuleWhoButton: { mr: 'कोणासाठी', hi: 'किसके लिए', en: 'Choose' },
  capsuleWhen: {
    mr: '⏳ {name} यांच्यासाठी. कधी उघडायचा?',
    hi: '⏳ {name} के लिए। कब खुले?',
    en: '⏳ For {name}. When should it open?',
  },
  capsuleWhenButton: { mr: 'कधी', hi: 'कब', en: 'When' },
  capsuleWhen_birthday: {
    mr: '🎂 पुढच्या वाढदिवसाला',
    hi: '🎂 अगले जन्मदिन पर',
    en: '🎂 Next birthday',
  },
  capsuleWhen_1y: { mr: '📅 एका वर्षाने', hi: '📅 एक साल बाद', en: '📅 In 1 year' },
  capsuleWhen_5y: { mr: '📅 ५ वर्षांनी', hi: '📅 5 साल बाद', en: '📅 In 5 years' },
  capsuleWhen_10y: { mr: '📅 १० वर्षांनी', hi: '📅 10 साल बाद', en: '📅 In 10 years' },
  capsuleWhen_date: { mr: '🗓️ तारीख मी सांगेन', hi: '🗓️ तारीख मैं बताऊँगा', en: '🗓️ A date I choose' },
  capsuleAskDate: {
    mr: '🗓️ कोणत्या तारखेला उघडायचा? दिवस/महिना/वर्ष पाठवा, उदा. 15/8/2031.',
    hi: '🗓️ किस तारीख़ को खुले? दिन/महीना/साल भेजें, जैसे 15/8/2031।',
    en: '🗓️ Which date should it open? Send day/month/year, e.g. 15/8/2031.',
  },
  capsuleBadDate: {
    mr: 'माफ करा, तारीख समजली नाही. पुढची एखादी तारीख अशी पाठवा: 15/8/2031.',
    hi: 'माफ़ कीजिए, तारीख़ समझ नहीं आई। आगे की कोई तारीख़ ऐसे भेजें: 15/8/2031।',
    en: "Sorry, I couldn't read that. Send a future date like 15/8/2031.",
  },
  capsuleRecord: {
    mr: '🎤 आता {name} यांच्यासाठी संदेश बोलून पाठवा. तो {date} पर्यंत बंद राहील 🔒',
    hi: '🎤 अब {name} के लिए संदेश बोलकर भेजिए। यह {date} तक बंद रहेगा 🔒',
    en: '🎤 Now say your message for {name}. It stays sealed until {date} 🔒',
  },
  capsuleSealed: {
    mr: '🔒 बंद केला! {name} यांना {date} ला मिळेल.',
    hi: '🔒 बंद कर दिया! {name} को {date} को मिलेगा।',
    en: '🔒 Sealed! {name} will get it on {date}.',
  },
  capsuleWaiting: {
    mr: '⏳ {name} यांनी तुमच्यासाठी एक टाइम कॅप्सूल ठेवला आहे. तो {date} ला उघडेल 🎁',
    hi: '⏳ {name} ने आपके लिए एक टाइम कैप्सूल रखा है। यह {date} को खुलेगा 🎁',
    en: '⏳ {name} has left you a time capsule. It opens on {date} 🎁',
  },
  capsuleOpen: {
    mr: '🎁 टाइम कॅप्सूल उघडला! {name} यांनी {recorded} ला तुमच्यासाठी हा संदेश ठेवला होता:\n\n{text}',
    hi: '🎁 टाइम कैप्सूल खुल गया! {name} ने {recorded} को आपके लिए यह संदेश रखा था:\n\n{text}',
    en: '🎁 Your time capsule has opened! {name} recorded this for you on {recorded}:\n\n{text}',
  },
  capsuleDelivered: {
    mr: '🎁 तुमचा टाइम कॅप्सूल आज {name} यांच्यासाठी उघडला.',
    hi: '🎁 आपका टाइम कैप्सूल आज {name} के लिए खुल गया।',
    en: '🎁 Your time capsule for {name} opened today.',
  },
  capsuleOpenedSummary: {
    mr: '{name} यांचा टाइम कॅप्सूल आज उघडला! ऐकायला उत्तर द्या.',
    hi: '{name} का टाइम कैप्सूल आज खुल गया! सुनने के लिए जवाब दें।',
    en: 'Your time capsule from {name} opened today! Reply to hear it.',
  },

  voicePromptOvi: {
    mr: '🌾 या आठवड्यात: जात्यावरची एखादी ओवी आठवते? गाऊन पाठवा, नातवंडं ऐकतील!',
    hi: '🌾 इस हफ़्ते: कोई लोकगीत या ओवी याद है? गाकर भेजिए, पोते-पोतियाँ सुनेंगे!',
    en: '🌾 This week: do you remember an Ovi or folk song? Sing it, and the grandchildren will hear it!',
  },
  voicePromptStory: {
    mr: '📖 या आठवड्यात: लहानपणीची एखादी गोष्ट सांगा. कुटुंबासाठी कायमची जपू.',
    hi: '📖 इस हफ़्ते: बचपन की कोई कहानी सुनाइए। परिवार के लिए हमेशा सहेजेंगे।',
    en: '📖 This week: tell a story from your childhood. We will keep it for the family forever.',
  },
  voicePromptRecipe: {
    mr: '🍲 या आठवड्यात: तुमचा खास पदार्थ शिकवा. कोणी बनवला की फोटो तुम्हाला येईल!',
    hi: '🍲 इस हफ़्ते: अपना ख़ास व्यंजन सिखाइए। कोई बनाएगा तो फ़ोटो आपको आएगी!',
    en: '🍲 This week: teach your special dish. When someone cooks it, you get the photo!',
  },
  voicePromptAbhang: {
    mr: '🙏 या आठवड्यात: तुमचा आवडता अभंग गाऊन पाठवा.',
    hi: '🙏 इस हफ़्ते: अपना पसंदीदा भजन गाकर भेजिए।',
    en: '🙏 This week: sing your favourite Abhang or bhajan.',
  },
  btnRecordNow: { mr: '🎤 आत्ता पाठवते', hi: '🎤 अभी भेजती हूँ', en: '🎤 Record now' },
  btnTreasure: { mr: '🧰 खजिना', hi: '🧰 खज़ाना', en: '🧰 Treasure' },

  // --- Mehfil Radio (Stage 4) ---
  menuRadio: { mr: '📻 मैफल रेडिओ', hi: '📻 महफ़िल रेडियो', en: '📻 Mehfil Radio' },
  menuFarmaish: { mr: '💌 रेडिओसाठी फर्माईश', hi: '💌 रेडियो पर फ़रमाइश', en: '💌 Radio dedication' },
  radioIntro: {
    mr: 'नमस्कार! मैफल रेडिओवर तुमचं स्वागत. या आठवड्यात तुमच्या कुटुंबाकडून {count} खास आवाज.',
    hi: 'नमस्ते! महफ़िल रेडियो पर आपका स्वागत है। इस हफ़्ते आपके परिवार से {count} ख़ास आवाज़ें।',
    en: 'Hello, and welcome to Mehfil Radio! This week, {count} special voices from your family.',
  },
  radioDedication: {
    mr: '{name} यांची फर्माईश.',
    hi: '{name} की फ़रमाइश।',
    en: 'A dedication from {name}.',
  },
  radioDedicationText: {
    mr: '{name} यांची फर्माईश: {text}',
    hi: '{name} की फ़रमाइश: {text}',
    en: 'A dedication from {name}: {text}',
  },
  radioDedicationLabel: {
    mr: '{name} यांची फर्माईश',
    hi: '{name} की फ़रमाइश',
    en: 'Dedication from {name}',
  },
  radioItem: {
    mr: 'आता ऐकूया, {name} यांची {kind}: {title}.',
    hi: 'अब सुनते हैं, {name} की {kind}: {title}।',
    en: "Now let's hear {name}'s {kind}: {title}.",
  },
  radioOutro: {
    mr: 'हा होता या आठवड्याचा मैफल रेडिओ. तुमचा आवाज पाठवत राहा. पुढच्या रविवारी पुन्हा भेटू!',
    hi: 'यह था इस हफ़्ते का महफ़िल रेडियो। अपनी आवाज़ भेजते रहिए। अगले रविवार फिर मिलेंगे!',
    en: "That was this week's Mehfil Radio. Keep sending your voices. See you next Sunday!",
  },
  radioShow: {
    mr: '📻 तुमच्या कुटुंबाचा या आठवड्याचा मैफल रेडिओ! यात:\n\n{contents}\n\nखालचा ऑडिओ ऐका 🎧',
    hi: '📻 आपके परिवार का इस हफ़्ते का महफ़िल रेडियो! इसमें:\n\n{contents}\n\nनीचे का ऑडियो सुनिए 🎧',
    en: "📻 Your family's Mehfil Radio for this week! In it:\n\n{contents}\n\nListen to the audio below 🎧",
  },
  radioSummary: {
    mr: 'तुमच्या कुटुंबाचा या आठवड्याचा मैफल रेडिओ तयार आहे! ऐकायला "रेडिओ" पाठवा.',
    hi: 'आपके परिवार का इस हफ़्ते का महफ़िल रेडियो तैयार है! सुनने के लिए "रेडियो" भेजें।',
    en: 'Your family\'s Mehfil Radio for this week is ready! Send "radio" to listen.',
  },
  radioNone: {
    mr: '📻 मैफल रेडिओ दर रविवारी येतो: आठवडाभरातल्या कुटुंबाच्या ओव्या, गोष्टी, रेसिपी आणि फर्माईशी. "ओवी" किंवा "फर्माईश" पाठवून सुरुवात करा!',
    hi: '📻 महफ़िल रेडियो हर रविवार आता है: हफ़्ते भर के परिवार के गीत, कहानियाँ, रेसिपी और फ़रमाइशें। "कहानी" या "फ़रमाइश" भेजकर शुरू कीजिए!',
    en: '📻 Mehfil Radio comes every Sunday: the week\'s family songs, stories, recipes and dedications. Send "story" or "dedication" to start!',
  },
  radioNoFamily: {
    mr: 'फर्माईशसाठी कुटुंबातलं कोणीतरी मैफलवर हवं. "कोड" पाठवून कुटुंबाला बोलवा.',
    hi: 'फ़रमाइश के लिए परिवार का कोई सदस्य महफ़िल पर होना चाहिए। "कोड" भेजकर परिवार को बुलाइए।',
    en: 'A dedication needs someone from your family on Mehfil. Send "code" to invite them.',
  },
  dedicationAsk: {
    mr: '💌 रविवारच्या मैफल रेडिओसाठी फर्माईश: कोणासाठी आणि का, ते बोलून पाठवा (उदा. "आईच्या ७५ व्या वाढदिवसासाठी!"). कार्यक्रमाच्या सुरुवातीला वाजेल.',
    hi: '💌 रविवार के महफ़िल रेडियो के लिए फ़रमाइश: किसके लिए और क्यों, बोलकर भेजिए (जैसे "माँ के 75वें जन्मदिन के लिए!")। कार्यक्रम की शुरुआत में बजेगी।',
    en: '💌 A dedication for Sunday\'s Mehfil Radio: say who it is for, and why (e.g. "For Aai\'s 75th birthday!"). It plays at the start of the show.',
  },
  dedicationSaved: {
    mr: '💌 फर्माईश जपली! रविवारच्या मैफल रेडिओच्या सुरुवातीला वाजेल.',
    hi: '💌 फ़रमाइश सहेज ली! रविवार के महफ़िल रेडियो की शुरुआत में बजेगी।',
    en: "💌 Dedication saved! It plays at the start of Sunday's Mehfil Radio.",
  },

  // --- pilot feedback (Stage 3) ---
  menuFeedback: { mr: '📝 तुमचं मत', hi: '📝 आपकी राय', en: '📝 Your feedback' },
  menuFeedbackDesc: {
    mr: 'मैफल कशी वाटते ते सांगा',
    hi: 'महफ़िल कैसी लगी, बताइए',
    en: 'Tell us how you like Mehfil',
  },
  feedbackAsk: {
    mr: '🙏 एक छोटा प्रश्न: तुम्हाला मैफल कशी वाटते?',
    hi: '🙏 एक छोटा सा सवाल: आपको महफ़िल कैसी लग रही है?',
    en: '🙏 A quick question: how do you like Mehfil?',
  },
  btnLove: { mr: '😍 खूप आवडते', hi: '😍 बहुत पसंद है', en: '😍 Love it' },
  btnOk: { mr: '🙂 ठीक आहे', hi: '🙂 ठीक है', en: '🙂 It is okay' },
  btnDislike: { mr: '🙁 आवडत नाही', hi: '🙁 पसंद नहीं', en: '🙁 Not for me' },
  feedbackThanks: {
    mr: 'धन्यवाद! 🌼 आणखी काही सांगायचं आहे का? काय आवडलं, काय बदलायला हवं? लिहा किंवा बोलून पाठवा 🎤',
    hi: 'धन्यवाद! 🌼 कुछ और बताना चाहेंगे? क्या अच्छा लगा, क्या बदलना चाहिए? लिखें या बोलकर भेजें 🎤',
    en: 'Thank you! 🌼 Anything else to tell us? What you like, what we should change? Type it or send a voice note 🎤',
  },
  feedbackSorry: {
    mr: 'सांगितल्याबद्दल धन्यवाद 🙏 काय आवडलं नाही ते सांगाल का? लिहा किंवा बोलून पाठवा 🎤 आम्ही नक्की सुधारणा करू.',
    hi: 'बताने के लिए धन्यवाद 🙏 क्या पसंद नहीं आया, बताएँगे? लिखें या बोलकर भेजें 🎤 हम ज़रूर सुधार करेंगे।',
    en: 'Thank you for telling us 🙏 What did you not like? Type it or send a voice note 🎤 We will make it better.',
  },
  btnNoThanks: { mr: 'नाही, धन्यवाद', hi: 'नहीं, धन्यवाद', en: 'No, thanks' },
  feedbackDone: {
    mr: 'तुमचं मत आमच्यापर्यंत पोहोचलं. खूप खूप धन्यवाद! 🙏',
    hi: 'आपकी राय हम तक पहुँच गई। बहुत-बहुत धन्यवाद! 🙏',
    en: 'Your feedback has reached us. Thank you so much! 🙏',
  },

  // --- care: medicine reminders and scam check (Stage 5) ---
  menuMedicine: { mr: '💊 औषधं', hi: '💊 दवाइयाँ', en: '💊 Medicines' },
  menuMedicineDesc: {
    mr: 'औषधाच्या वेळेची आठवण',
    hi: 'दवा के समय की याद',
    en: 'Reminders to take medicines',
  },
  menuScam: { mr: '🚨 खरं की फसवं?', hi: '🚨 सच या धोखा?', en: '🚨 Real or scam?' },
  menuScamDesc: {
    mr: 'संशयास्पद मेसेज तपासा',
    hi: 'शक वाला मैसेज जाँचें',
    en: 'Check a suspicious message',
  },
  slotMorning: { mr: 'सकाळ', hi: 'सुबह', en: 'Morning' },
  slotAfternoon: { mr: 'दुपार', hi: 'दोपहर', en: 'Afternoon' },
  slotEvening: { mr: 'संध्याकाळ', hi: 'शाम', en: 'Evening' },
  slotNight: { mr: 'रात्र', hi: 'रात', en: 'Night' },
  schedM: { mr: 'सकाळी', hi: 'सुबह', en: 'Morning' },
  schedA: { mr: 'दुपारी', hi: 'दोपहर', en: 'Afternoon' },
  schedE: { mr: 'संध्याकाळी', hi: 'शाम', en: 'Evening' },
  schedN: { mr: 'रात्री', hi: 'रात', en: 'Night' },
  schedMN: { mr: 'सकाळी + रात्री', hi: 'सुबह + रात', en: 'Morning + night' },
  schedMAN: { mr: 'सकाळ, दुपार, रात्र', hi: 'सुबह, दोपहर, रात', en: 'Morning, noon, night' },
  schedMAEN: { mr: 'दिवसातून 4 वेळा', hi: 'दिन में 4 बार', en: '4 times a day' },
  foodBefore: { mr: 'जेवणापूर्वी', hi: 'खाने से पहले', en: 'before food' },
  foodAfter: { mr: 'जेवणानंतर', hi: 'खाने के बाद', en: 'after food' },
  foodWith: { mr: 'जेवणासोबत', hi: 'खाने के साथ', en: 'with food' },
  medWhenNeeded: { mr: 'फक्त गरज असेल तेव्हा', hi: 'सिर्फ़ ज़रूरत पर', en: 'only when needed' },
  medWhose: {
    mr: 'कोणाची औषधं?',
    hi: 'किसकी दवाइयाँ?',
    en: 'Whose medicines?',
  },
  medListTitle: { mr: '💊 औषधं — {name}', hi: '💊 दवाइयाँ — {name}', en: '💊 Medicines — {name}' },
  medNone: {
    mr: 'अजून एकही औषध जोडलेलं नाही. जोडलं की ठरलेल्या वेळी मी आठवण करीन. 🙏',
    hi: 'अभी कोई दवा नहीं जोड़ी गई है। जोड़ने पर तय समय पर मैं याद दिलाऊँगा। 🙏',
    en: "No medicines added yet. Add one and I'll send a reminder at the right time. 🙏",
  },
  medMenuBody: { mr: 'काय करायचं?', hi: 'क्या करना है?', en: 'What would you like to do?' },
  medRowAdd: { mr: '➕ औषध जोडा', hi: '➕ दवा जोड़ें', en: '➕ Add a medicine' },
  medRowAddDesc: {
    mr: 'नाव लिहा किंवा बोला',
    hi: 'नाम लिखें या बोलें',
    en: 'Type or say its name',
  },
  medRowPhoto: { mr: '📷 प्रिस्क्रिप्शन फोटो', hi: '📷 पर्चे की फ़ोटो', en: '📷 Prescription photo' },
  medRowPhotoDesc: {
    mr: 'फोटोवरून औषधं वाचतो',
    hi: 'फ़ोटो से दवाइयाँ पढ़ूँगा',
    en: 'I read the medicines from it',
  },
  medRowTimes: { mr: '⏰ आठवणीच्या वेळा', hi: '⏰ याद का समय', en: '⏰ Reminder times' },
  medRowTimesDesc: {
    mr: 'सकाळ, दुपार, संध्याकाळ, रात्र',
    hi: 'सुबह, दोपहर, शाम, रात',
    en: 'Morning, afternoon, evening, night',
  },
  medRowRemove: { mr: '🗑️ औषध काढा', hi: '🗑️ दवा हटाएँ', en: '🗑️ Remove a medicine' },
  medRowRemoveDesc: {
    mr: 'बंद झालेलं औषध',
    hi: 'जो दवा बंद हो गई',
    en: 'One that was stopped',
  },
  medAskName: {
    mr: '💊 औषधाचं नाव आणि डोस लिहा किंवा बोलून पाठवा 🎤\nउदा. "BP ची गोळी 5 mg"',
    hi: '💊 दवा का नाम और खुराक लिखें या बोलकर भेजें 🎤\nजैसे "BP की गोली 5 mg"',
    en: '💊 Type or say the medicine name and dose 🎤\nFor example "BP tablet 5 mg"',
  },
  medAskSlots: {
    mr: '"{medicine}" कधी घ्यायचं?',
    hi: '"{medicine}" कब लेनी है?',
    en: 'When should "{medicine}" be taken?',
  },
  medSlotsButton: { mr: 'वेळ निवडा', hi: 'समय चुनें', en: 'Choose times' },
  medSavedSelf: {
    mr: '✅ "{medicine}" जोडलं. मी तुम्हाला {times} आठवण करीन.',
    hi: '✅ "{medicine}" जोड़ दी। मैं आपको {times} याद दिलाऊँगा।',
    en: '✅ "{medicine}" added. I\'ll remind you at {times}.',
  },
  medSavedFor: {
    mr: '✅ "{medicine}" जोडलं. {name} यांना {times} आठवण येईल. घेतलं नाही तर तुम्हाला कळवीन.',
    hi: '✅ "{medicine}" जोड़ दी। {name} को {times} याद दिलाया जाएगा। न लें तो आपको बताऊँगा।',
    en: '✅ "{medicine}" added. {name} will get a reminder at {times}. If it is not taken, I\'ll tell you.',
  },
  medAddedForYou: {
    mr: '💊 {by} यांनी तुमचं औषध जोडलं: {medicine}. मी तुम्हाला {times} आठवण करीन. 🙏',
    hi: '💊 {by} ने आपकी दवा जोड़ी: {medicine}। मैं आपको {times} याद दिलाऊँगा। 🙏',
    en: "💊 {by} added your medicine: {medicine}. I'll remind you at {times}. 🙏",
  },
  btnAddAnother: { mr: '➕ आणखी एक', hi: '➕ एक और', en: '➕ Add another' },
  btnMedicines: { mr: '💊 औषधं', hi: '💊 दवाइयाँ', en: '💊 Medicines' },
  medAskPhoto: {
    mr: '📷 प्रिस्क्रिप्शनचा स्पष्ट फोटो पाठवा. उजेडात, सगळं अक्षर दिसेल असा.',
    hi: '📷 पर्चे की साफ़ फ़ोटो भेजें, रोशनी में, ताकि सब लिखा दिखे।',
    en: '📷 Send a clear photo of the prescription, in good light, with all the writing showing.',
  },
  medPhotoNeeded: {
    mr: 'कृपया प्रिस्क्रिप्शनचा फोटो पाठवा 📷',
    hi: 'कृपया पर्चे की फ़ोटो भेजें 📷',
    en: 'Please send a photo of the prescription 📷',
  },
  medAiOff: {
    mr: 'आत्ता फोटो वाचण्याची सोय चालू नाही. कृपया "औषध जोडा" वापरून नाव लिहा.',
    hi: 'अभी फ़ोटो पढ़ने की सुविधा चालू नहीं है। कृपया "दवा जोड़ें" से नाम लिखें।',
    en: 'Reading photos is not available right now. Please use "Add a medicine" and type the name.',
  },
  medNotPrescription: {
    mr: 'हा फोटो प्रिस्क्रिप्शनचा वाटत नाही. डॉक्टरांनी लिहून दिलेल्या कागदाचा फोटो पाठवा.',
    hi: 'यह फ़ोटो पर्चे की नहीं लगती। डॉक्टर के लिखे पर्चे की फ़ोटो भेजें।',
    en: "This doesn't look like a prescription. Please send a photo of the doctor's prescription.",
  },
  medUnreadable: {
    mr: 'माफ करा, यातली औषधं नीट वाचता आली नाहीत. आणखी स्पष्ट फोटो पाठवा किंवा "औषध जोडा" वापरा.',
    hi: 'माफ़ कीजिए, इसमें दवाइयाँ ठीक से पढ़ी नहीं गईं। और साफ़ फ़ोटो भेजें या "दवा जोड़ें" इस्तेमाल करें।',
    en: 'Sorry, I could not read the medicines. Send a clearer photo, or use "Add a medicine".',
  },
  medRxHeader: {
    mr: '📋 प्रिस्क्रिप्शनमध्ये मला हे दिसलं ({name}):',
    hi: '📋 पर्चे में मुझे यह दिखा ({name}):',
    en: '📋 This is what I read on the prescription ({name}):',
  },
  medRxOther: { mr: '📌 इतर सूचना', hi: '📌 बाकी निर्देश', en: '📌 Other instructions' },
  medRxUnclear: { mr: '❓ नीट वाचता आलं नाही', hi: '❓ ठीक से पढ़ा नहीं गया', en: '❓ Hard to read' },
  medRxWarning: {
    mr: '⚠️ मी चुकू शकतो. कृपया डॉक्टर किंवा केमिस्टकडून एकदा तपासून घ्या.',
    hi: '⚠️ मुझसे गलती हो सकती है। कृपया डॉक्टर या केमिस्ट से एक बार जाँच लें।',
    en: '⚠️ I can make mistakes. Please check this once with the doctor or chemist.',
  },
  medRxConfirm: {
    mr: 'हे बरोबर आहे का? बरोबर असेल तर {name} यांच्यासाठी आठवणी चालू करतो.',
    hi: 'क्या यह सही है? सही हो तो {name} के लिए याद दिलाना शुरू करूँ।',
    en: 'Is this right? If so, I will start reminders for {name}.',
  },
  btnCorrect: { mr: '✅ बरोबर', hi: '✅ सही है', en: '✅ Correct' },
  btnWrong: { mr: '❌ चूक आहे', hi: '❌ गलत है', en: '❌ Wrong' },
  medRxNothingToRemind: {
    mr: 'यातलं कोणतंही औषध ठरलेल्या वेळी घ्यायचं नाही, म्हणून आठवण लावली नाही.',
    hi: 'इनमें से कोई दवा तय समय पर नहीं लेनी, इसलिए याद नहीं लगाई।',
    en: 'None of these is taken at a fixed time, so no reminders were set.',
  },
  medRxSaved: {
    mr: '✅ आठवणी चालू केल्या: {times}.',
    hi: '✅ याद दिलाना शुरू: {times}।',
    en: '✅ Reminders are on: {times}.',
  },
  medRxDiscarded: {
    mr: 'ठीक आहे, ही औषधं काढून टाकली. नाव लिहून जोडायचं असेल तर "औषध" लिहा.',
    hi: 'ठीक है, ये दवाइयाँ हटा दीं। नाम लिखकर जोड़नी हों तो "दवा" लिखें।',
    en: 'Okay, I removed these. To add medicines by name, send "medicine".',
  },
  medTimesTitle: {
    mr: '⏰ आठवणीच्या वेळा ({name}). बदलायची असेल ती निवडा:',
    hi: '⏰ याद के समय ({name})। जो बदलना हो, चुनें:',
    en: '⏰ Reminder times ({name}). Choose one to change:',
  },
  medTimePick: {
    mr: '{slot}: किती वाजता आठवण करू?',
    hi: '{slot}: कितने बजे याद दिलाऊँ?',
    en: '{slot}: what time should I remind?',
  },
  medTimeSet: {
    mr: '✅ {slot}ची आठवण आता {time} ला.',
    hi: '✅ {slot} की याद अब {time} पर।',
    en: '✅ {slot} reminder is now at {time}.',
  },
  medRemovePick: {
    mr: 'कोणतं औषध काढायचं?',
    hi: 'कौन-सी दवा हटानी है?',
    en: 'Which medicine should I remove?',
  },
  medRemoved: {
    mr: '🗑️ "{medicine}" काढलं. आता त्याची आठवण येणार नाही.',
    hi: '🗑️ "{medicine}" हटा दी। अब उसकी याद नहीं आएगी।',
    en: '🗑️ "{medicine}" removed. No more reminders for it.',
  },
  medReminder: {
    mr: '💊 {name}, औषधाची वेळ झाली ({slot}, {time}):\n{medicines}\n\nघेतल्यावर खालचं बटण दाबा 👇',
    hi: '💊 {name}, दवा का समय हो गया ({slot}, {time}):\n{medicines}\n\nलेने के बाद नीचे का बटन दबाएँ 👇',
    en: "💊 {name}, it's medicine time ({slot}, {time}):\n{medicines}\n\nTap the button below once taken 👇",
  },
  medReminderLine: {
    mr: '💊 औषधाची वेळ ({slot}): {medicines}. घेतल्यावर "घेतली" असं लिहा.',
    hi: '💊 दवा का समय ({slot}): {medicines}। लेने के बाद "ले ली" लिखें।',
    en: '💊 Medicine time ({slot}): {medicines}. Reply "taken" once taken.',
  },
  btnTaken: { mr: '✅ घेतली', hi: '✅ ले ली', en: '✅ Taken' },
  btnSendMessage: { mr: '📩 संदेश पाठवा', hi: '📩 संदेश भेजें', en: '📩 Send a message' },
  medTakenAck: {
    mr: '👍 छान! नोंद केली. काळजी घ्या 🙏',
    hi: '👍 बहुत अच्छे! दर्ज कर लिया। अपना ध्यान रखें 🙏',
    en: '👍 Well done! Noted. Take care 🙏',
  },
  medNothingToMark: {
    mr: 'आत्ता नोंद करण्यासारखी कोणतीही आठवण नाही. 🙂',
    hi: 'अभी दर्ज करने के लिए कोई याद नहीं है। 🙂',
    en: 'There is no reminder to mark right now. 🙂',
  },
  medMissedFamily: {
    mr: '⏰ {name} यांनी {slot}ची ({time}) औषधं घेतल्याचं अजून सांगितलं नाही:\n{medicines}\n\nएकदा फोन करून विचारता का?',
    hi: '⏰ {name} ने {slot} की ({time}) दवा लेने के बारे में अभी तक नहीं बताया:\n{medicines}\n\nएक बार फ़ोन करके पूछ लेंगे?',
    en: "⏰ {name} hasn't said they took the {slot} medicines ({time}) yet:\n{medicines}\n\nMaybe give them a call?",
  },
  medMissedLine: {
    mr: '⏰ {name}: {slot}ची औषधं घेतल्याचं अजून कळलं नाही.',
    hi: '⏰ {name}: {slot} की दवा लेने की ख़बर अभी नहीं आई।',
    en: '⏰ {name}: no word yet on the {slot} medicines.',
  },
  medTakenLate: {
    mr: '✅ {name} यांनी {slot}ची औषधं घेतली.',
    hi: '✅ {name} ने {slot} की दवा ले ली।',
    en: '✅ {name} has taken the {slot} medicines.',
  },
  pulseMedicines: {
    mr: '💊 औषधं: {total} पैकी {taken} वेळा घेतली',
    hi: '💊 दवाइयाँ: {total} में से {taken} बार ली',
    en: '💊 Medicines: taken {taken} of {total} times',
  },
  scamAsk: {
    mr: '🔎 संशयास्पद मेसेज इथे फॉरवर्ड करा, किंवा त्याचा स्क्रीनशॉट पाठवा. मी तपासून सांगतो.',
    hi: '🔎 शक वाला मैसेज यहाँ फ़ॉरवर्ड करें, या उसका स्क्रीनशॉट भेजें। मैं जाँचकर बताऊँगा।',
    en: '🔎 Forward the suspicious message here, or send a screenshot of it. I will check it.',
  },
  scamAuto: {
    mr: '🔎 हा फॉरवर्ड केलेला मेसेज मी तपासला:',
    hi: '🔎 यह फ़ॉरवर्ड किया मैसेज मैंने जाँचा:',
    en: '🔎 I checked this forwarded message:',
  },
  scamFake: {
    mr: '🚨 हा फसवा मेसेज वाटतो! उत्तर देऊ नका, लिंक उघडू नका, पैसे पाठवू नका.',
    hi: '🚨 यह धोखे वाला मैसेज लगता है! जवाब न दें, लिंक न खोलें, पैसे न भेजें।',
    en: "🚨 This looks like a scam! Don't reply, don't open any link, don't send money.",
  },
  scamSuspicious: {
    mr: '⚠️ हा मेसेज संशयास्पद वाटतो. काहीही करण्यापूर्वी घरच्यांना विचारा.',
    hi: '⚠️ यह मैसेज शक वाला लगता है। कुछ भी करने से पहले घरवालों से पूछ लें।',
    en: '⚠️ This message looks suspicious. Ask your family before doing anything.',
  },
  scamSafe: {
    mr: '✅ यात फसवणुकीची लक्षणं दिसत नाहीत.',
    hi: '✅ इसमें धोखे के लक्षण नहीं दिखते।',
    en: "✅ I don't see signs of a scam in this.",
  },
  scamUnsure: {
    mr: '🤔 नक्की सांगता येत नाही. पैसे, OTP किंवा लिंक मागितली असेल तर काहीही करू नका.',
    hi: '🤔 पक्का नहीं कह सकता। अगर पैसे, OTP या लिंक माँगी है तो कुछ न करें।',
    en: "🤔 I can't be sure. If it asks for money, an OTP or a link click, don't do it.",
  },
  scamSignsFound: {
    mr: 'यात लिंक, पैसे, OTP, बक्षीस किंवा धमकीसारखे शब्द आहेत.',
    hi: 'इसमें लिंक, पैसे, OTP, इनाम या धमकी जैसे शब्द हैं।',
    en: 'It has a link, or words about money, an OTP, a prize or a threat.',
  },
  scamNeedText: {
    mr: 'आत्ता स्क्रीनशॉट वाचता येत नाही. कृपया मेसेज इथे फॉरवर्ड करा.',
    hi: 'अभी स्क्रीनशॉट पढ़ नहीं सकता। कृपया मैसेज यहाँ फ़ॉरवर्ड करें।',
    en: "I can't read screenshots right now. Please forward the message itself.",
  },
  scamSafety: {
    mr: '🔒 लक्षात ठेवा: OTP, PIN, पासवर्ड कोणालाही सांगू नका, बँकेलाही नाही. फसवणूक झाली तर लगेच 1930 वर फोन करा.',
    hi: '🔒 याद रखें: OTP, PIN, पासवर्ड किसी को न बताएँ, बैंक को भी नहीं। धोखा हो जाए तो तुरंत 1930 पर फ़ोन करें।',
    en: '🔒 Remember: never share an OTP, PIN or password with anyone, not even the bank. If you are cheated, call 1930 right away.',
  },

  // --- care part B: health menu, Virtual Wari, yoga, doctor visits (Stage 5) ---
  menuCare: { mr: '💚 तब्येत आणि वारी', hi: '💚 सेहत और वारी', en: '💚 Health & Wari' },
  menuCareDesc: {
    mr: 'औषधं, वारी, योग, डॉक्टर, फसवणूक',
    hi: 'दवा, वारी, योग, डॉक्टर, धोखा',
    en: 'Medicines, Wari, yoga, doctor, scams',
  },
  careMenuBody: {
    mr: '💚 तब्येतीसाठी आज काय करूया?',
    hi: '💚 सेहत के लिए आज क्या करें?',
    en: '💚 What shall we do for your health today?',
  },
  menuWari: { mr: '🚩 वारी', hi: '🚩 वारी', en: '🚩 Virtual Wari' },
  menuWariDesc: {
    mr: 'रोज चालून पंढरपूरपर्यंत',
    hi: 'रोज़ चलकर पंढरपुर तक',
    en: 'Walk daily, all the way to Pandharpur',
  },
  menuYoga: { mr: '🧘 ५ मिनिटं योग', hi: '🧘 ५ मिनट योग', en: '🧘 5-minute yoga' },
  menuYogaDesc: {
    mr: 'खुर्चीत बसून सोपा योग',
    hi: 'कुर्सी पर बैठकर आसान योग',
    en: 'Easy yoga on a chair',
  },
  menuDoctor: { mr: '🩺 डॉक्टरांचा सल्ला', hi: '🩺 डॉक्टर की सलाह', en: "🩺 Doctor's advice" },
  menuDoctorDesc: {
    mr: 'डॉक्टर काय म्हणाले, सोप्या शब्दांत',
    hi: 'डॉक्टर ने क्या कहा, आसान शब्दों में',
    en: 'What the doctor said, in simple words',
  },
  wariTitle: {
    mr: '🚩 आपली वारी: आळंदी ते पंढरपूर',
    hi: '🚩 हमारी वारी: आलंदी से पंढरपुर',
    en: '🚩 Our Wari: Alandi to Pandharpur',
  },
  wariStatus: {
    mr: '{bar}\nकुटुंबाने {km} किमी चालून झाले. शेवटचा मुक्काम: {stop}.\nपुढचा मुक्काम: {next}, अजून {left} किमी.',
    hi: '{bar}\nपरिवार {km} किमी चल चुका है। पिछला पड़ाव: {stop}।\nअगला पड़ाव: {next}, अभी {left} किमी।',
    en: '{bar}\nThe family has walked {km} km. Last stop: {stop}.\nNext stop: {next}, {left} km to go.',
  },
  wariLaps: {
    mr: '🏅 पूर्ण झालेल्या वाऱ्या: {laps}',
    hi: '🏅 पूरी हुई वारियाँ: {laps}',
    en: '🏅 Waris completed: {laps}',
  },
  wariWeek: {
    mr: '👣 या आठवड्यात: {list}',
    hi: '👣 इस हफ़्ते: {list}',
    en: '👣 This week: {list}',
  },
  wariAskWalk: {
    mr: 'आज किती चाललात? बटण दाबा, किंवा "दुसरं" दाबून लिहा/बोला. घरात, गच्चीत, बागेत, सगळं चालणं मोजतं! 🙂',
    hi: 'आज कितना चले? बटन दबाएँ, या "और" दबाकर लिखें/बोलें। घर में, छत पर, बगीचे में, सब चलना गिना जाता है! 🙂',
    en: 'How much did you walk today? Tap a button, or tap "Other" to type or say it. Indoors, on the terrace, in the park: it all counts! 🙂',
  },
  btnWalk15: { mr: '🚶 15 मिनिटं', hi: '🚶 15 मिनट', en: '🚶 15 minutes' },
  btnWalk30: { mr: '🚶 30 मिनिटं', hi: '🚶 30 मिनट', en: '🚶 30 minutes' },
  btnWalkOther: { mr: '✍️ दुसरं', hi: '✍️ और', en: '✍️ Other' },
  wariAskAmount: {
    mr: 'किती चाललात? लिहा किंवा बोला: "45 मिनिटे", "2 km" किंवा "3000 पावलं".',
    hi: 'कितना चले? लिखें या बोलें: "45 मिनट", "2 km" या "3000 कदम"।',
    en: 'How much did you walk? Type or say it: "45 minutes", "2 km" or "3000 steps".',
  },
  wariBadAmount: {
    mr: 'समजलं नाही. असं लिहा: "30 मिनिटे" किंवा "2 km".',
    hi: 'समझ नहीं आया। ऐसे लिखें: "30 मिनट" या "2 km"।',
    en: 'I did not get that. Write it like "30 minutes" or "2 km".',
  },
  wariLogged: {
    mr: '👣 छान! {km} किमी जोडले. कुटुंबाची वारी आता {total} किमी.',
    hi: '👣 बहुत बढ़िया! {km} किमी जुड़े। परिवार की वारी अब {total} किमी।',
    en: "👣 Well done! {km} km added. The family's Wari is now at {total} km.",
  },
  wariDayFull: {
    mr: '🙂 आज खूप चाललात! एका दिवसात {max} किमीपर्यंतच मोजतो. उद्या पुन्हा!',
    hi: '🙂 आज बहुत चले! एक दिन में {max} किमी तक ही गिनता हूँ। कल फिर!',
    en: '🙂 You walked a lot today! I count up to {max} km a day. More tomorrow!',
  },
  wariReached: {
    mr: '🚩 वारी {stop}ला पोहोचली! {note}',
    hi: '🚩 वारी {stop} पहुँच गई! {note}',
    en: '🚩 The Wari has reached {stop}! {note}',
  },
  wariReachedFamily: {
    mr: '🚩 {name} यांच्या चालण्याने कुटुंबाची वारी {stop}ला पोहोचली! {note}',
    hi: '🚩 {name} के चलने से परिवार की वारी {stop} पहुँच गई! {note}',
    en: "🚩 Thanks to {name}'s walk, the family's Wari has reached {stop}! {note}",
  },
  wariNewLap: {
    mr: 'वारी क्रमांक {lap} पूर्ण! 🏅 पुढची वारी पुन्हा आळंदीहून.',
    hi: 'वारी नंबर {lap} पूरी! 🏅 अगली वारी फिर आलंदी से।',
    en: 'Wari number {lap} complete! 🏅 The next one starts again from Alandi.',
  },
  btnLogWalk: { mr: '🚶 चालणं नोंदवा', hi: '🚶 चलना दर्ज करें', en: '🚶 Log a walk' },
  yogaIntro: {
    mr: '🧘 ५ मिनिटं योग: {title}\nखुर्चीत आरामात बसा. सावकाश करा.',
    hi: '🧘 ५ मिनट योग: {title}\nकुर्सी पर आराम से बैठें। धीरे-धीरे करें।',
    en: '🧘 5-minute yoga: {title}\nSit comfortably on a chair. Go slowly.',
  },
  yogaSafety: {
    mr: '⚠️ दुखलं किंवा चक्कर आली तर लगेच थांबा. नुकतीच शस्त्रक्रिया झाली असेल किंवा काही त्रास असेल तर आधी डॉक्टरांना विचारा.',
    hi: '⚠️ दर्द हो या चक्कर आए तो तुरंत रुक जाएँ। हाल में ऑपरेशन हुआ हो या कोई तकलीफ़ हो तो पहले डॉक्टर से पूछें।',
    en: '⚠️ Stop at once if anything hurts or you feel dizzy. If you had surgery recently or have a health problem, ask your doctor first.',
  },
  btnYogaDone: { mr: '✅ झालं!', hi: '✅ हो गया!', en: '✅ Done!' },
  yogaDone: {
    mr: '🌸 शाब्बास! आजचा योग पूर्ण. उद्या नवीन प्रकार.',
    hi: '🌸 शाबाश! आज का योग पूरा। कल नया तरीका।',
    en: "🌸 Well done! Today's yoga is done. A new one tomorrow.",
  },
  yogaAlready: {
    mr: '🌸 आजचा योग आधीच नोंदला आहे. शाब्बास!',
    hi: '🌸 आज का योग पहले ही दर्ज है। शाबाश!',
    en: "🌸 Today's yoga is already noted. Well done!",
  },
  pulseWalk: { mr: '🚶 चालणं: {km} किमी', hi: '🚶 चलना: {km} किमी', en: '🚶 Walked: {km} km' },
  pulseYoga: { mr: '🧘 योग केला', hi: '🧘 योग किया', en: '🧘 Did yoga' },
  doctorWhose: {
    mr: 'कोणाच्या डॉक्टर भेटीबद्दल?',
    hi: 'किसकी डॉक्टर विज़िट के बारे में?',
    en: "Whose doctor's visit?",
  },
  doctorMenu: {
    mr: '🩺 डॉक्टरांचा सल्ला — {name}\n\nडॉक्टर जे सांगतात ते व्हॉइस नोटमध्ये रेकॉर्ड करा. मी सोप्या शब्दांत सारांश करून कुटुंबाला पाठवतो, आणि औषधांच्या आठवणी लावू शकतो.',
    hi: '🩺 डॉक्टर की सलाह — {name}\n\nडॉक्टर जो बताते हैं, उसे वॉइस नोट में रिकॉर्ड करें। मैं आसान शब्दों में सारांश बनाकर परिवार को भेजूँगा, और दवा की याद लगा सकता हूँ।',
    en: "🩺 Doctor's advice — {name}\n\nRecord what the doctor says as a voice note. I'll send the family a summary in simple words, and can set medicine reminders.",
  },
  btnRecordVisit: { mr: '🎙️ सल्ला रेकॉर्ड करा', hi: '🎙️ रिकॉर्ड करें', en: '🎙️ Record advice' },
  btnPastVisits: { mr: '📋 आधीच्या भेटी', hi: '📋 पिछली विज़िट', en: '📋 Past visits' },
  doctorAskRecord: {
    mr: '🎙️ डॉक्टर बोलत असताना व्हॉइस नोट रेकॉर्ड करा (आधी त्यांची परवानगी घ्या), किंवा त्यांनी काय सांगितलं ते लिहा. सारांश {name} यांच्या कुटुंबाला जाईल.',
    hi: '🎙️ डॉक्टर के बोलते समय वॉइस नोट रिकॉर्ड करें (पहले उनकी अनुमति लें), या उन्होंने जो कहा वह लिखें। सारांश {name} के परिवार को जाएगा।',
    en: "🎙️ Record a voice note while the doctor speaks (ask their permission first), or type what they said. The summary goes to {name}'s family.",
  },
  doctorTooShort: {
    mr: 'हे खूप छोटं आहे किंवा नीट ऐकू आलं नाही. डॉक्टरांनी काय सांगितलं ते पुन्हा पाठवा.',
    hi: 'यह बहुत छोटा है या ठीक से सुनाई नहीं दिया। डॉक्टर ने जो कहा, फिर से भेजें।',
    en: 'That is too short, or I could not hear it well. Please send what the doctor said again.',
  },
  doctorAiOff: {
    mr: 'आत्ता सारांश करण्याची सोय चालू नाही. नंतर पुन्हा प्रयत्न करा.',
    hi: 'अभी सारांश बनाने की सुविधा चालू नहीं है। बाद में फिर कोशिश करें।',
    en: 'Summaries are not available right now. Please try again later.',
  },
  doctorCardTitle: {
    mr: '🩺 {name} · डॉक्टरांचा सल्ला · {date}',
    hi: '🩺 {name} · डॉक्टर की सलाह · {date}',
    en: "🩺 {name} · doctor's advice · {date}",
  },
  doctorMedicines: { mr: '💊 औषधं', hi: '💊 दवाइयाँ', en: '💊 Medicines' },
  doctorFood: { mr: '🍽️ आहार', hi: '🍽️ खान-पान', en: '🍽️ Food' },
  doctorTests: { mr: '🧪 तपासण्या', hi: '🧪 जाँचें', en: '🧪 Tests' },
  doctorNext: {
    mr: '📅 पुढची भेट: {when}',
    hi: '📅 अगली विज़िट: {when}',
    en: '📅 Next visit: {when}',
  },
  doctorWarning: {
    mr: '⚠️ हा सारांश फक्त डॉक्टरांच्या शब्दांवरून आहे; मी चुकू शकतो. शंका असल्यास डॉक्टरांना विचारा.',
    hi: '⚠️ यह सारांश सिर्फ़ डॉक्टर के शब्दों से है; मुझसे गलती हो सकती है। शक हो तो डॉक्टर से पूछें।',
    en: "⚠️ This summary is only from the doctor's words, and I can make mistakes. If in doubt, ask the doctor.",
  },
  doctorSetReminders: {
    mr: 'या औषधांच्या आठवणी {name} यांना लावू का?',
    hi: 'इन दवाइयों की याद {name} को लगाऊँ?',
    en: 'Shall I set reminders for these medicines for {name}?',
  },
  btnSetReminders: { mr: '⏰ आठवण लावा', hi: '⏰ याद लगाएँ', en: '⏰ Set reminders' },
  doctorShared: {
    mr: '🩺 {by} यांनी {name} यांच्या डॉक्टर भेटीचा सारांश पाठवला:',
    hi: '🩺 {by} ने {name} की डॉक्टर विज़िट का सारांश भेजा:',
    en: "🩺 {by} sent a summary of {name}'s doctor visit:",
  },
  doctorSharedLine: {
    mr: '🩺 {name} यांच्या डॉक्टर भेटीचा सारांश आला आहे.',
    hi: '🩺 {name} की डॉक्टर विज़िट का सारांश आया है।',
    en: "🩺 A summary of {name}'s doctor visit has arrived.",
  },
  btnListen: { mr: '🎧 ऐका', hi: '🎧 सुनें', en: '🎧 Listen' },
  doctorNoVisits: {
    mr: 'अजून एकही भेट नोंदलेली नाही.',
    hi: 'अभी कोई विज़िट दर्ज नहीं है।',
    en: 'No visits recorded yet.',
  },
  doctorPastTitle: {
    mr: '📋 आधीच्या डॉक्टर भेटी ({name}):',
    hi: '📋 पिछली डॉक्टर विज़िट ({name}):',
    en: '📋 Past doctor visits ({name}):',
  },

  // --- Family plan and limits (Stage 6) ---
  menuPlan: { mr: '⭐ फॅमिली प्लॅन', hi: '⭐ फ़ैमिली प्लान', en: '⭐ Family plan' },
  menuPlanDesc: { mr: 'प्लॅन आणि पेमेंट', hi: 'प्लान और भुगतान', en: 'Plan and payment' },
  planFree: {
    mr: '🎉 सध्या मैफलमधलं सगळं मोफत आहे!',
    hi: '🎉 अभी महफ़िल में सब कुछ मुफ़्त है!',
    en: '🎉 Everything in Mehfil is free right now!',
  },
  planTrial: {
    mr: '⭐ तुमच्या कुटुंबाची मोफत ट्रायल {date} पर्यंत आहे. त्यानंतर फॅमिली प्लॅन ₹{inr} महिना.',
    hi: '⭐ आपके परिवार का मुफ़्त ट्रायल {date} तक है। उसके बाद फ़ैमिली प्लान ₹{inr} महीना।',
    en: "⭐ Your family's free trial runs until {date}. After that, the Family plan is ₹{inr} a month.",
  },
  planPaid: {
    mr: '⭐ फॅमिली प्लॅन {date} पर्यंत चालू आहे. धन्यवाद! 🙏 पुढच्या महिन्याचे आधीच भरू शकता.',
    hi: '⭐ फ़ैमिली प्लान {date} तक चालू है। धन्यवाद! 🙏 अगले महीने का पहले से भर सकते हैं।',
    en: '⭐ The Family plan is on until {date}. Thank you! 🙏 You can pay for the next month early.',
  },
  planExpired: {
    mr: '⭐ फॅमिली प्लॅन {date} ला संपला. पुन्हा सुरू करा: ₹{inr} महिना.',
    hi: '⭐ फ़ैमिली प्लान {date} को ख़त्म हो गया। फिर शुरू करें: ₹{inr} महीना।',
    en: '⭐ The Family plan ended on {date}. Start it again: ₹{inr} a month.',
  },
  planIncludes: {
    mr: 'फॅमिली प्लॅनमध्ये: कुटुंबासोबत तंबोला, संध्याकाळचं कुटुंब कार्ड, शांततेचे अलर्ट, औषधांच्या आठवणी, डॉक्टरांच्या सल्ल्याचा सारांश. खेळ, गप्पा, आवाज कोपरा, रेडिओ, SOS आणि फसवणूक तपासणी नेहमी मोफत.',
    hi: 'फ़ैमिली प्लान में: परिवार के साथ तंबोला, शाम का परिवार कार्ड, चुप्पी के अलर्ट, दवा की याद, डॉक्टर की सलाह का सारांश। खेल, बातें, आवाज़ कोना, रेडियो, SOS और धोखा जाँच हमेशा मुफ़्त।',
    en: "The Family plan has: Tambola with family, the evening family card, quiet-day alerts, medicine reminders, doctor's advice summaries. Games, chat, the voice corner, radio, SOS and the scam check are always free.",
  },
  planChoose: {
    mr: 'कसं भरायचं?',
    hi: 'कैसे भरना है?',
    en: 'How would you like to pay?',
  },
  planNeeded: {
    mr: '⭐ हे मैफल फॅमिली प्लॅनमध्ये आहे, आणि मोफत ट्रायल संपली आहे. ₹{inr} महिना भरून पुन्हा सुरू करा.',
    hi: '⭐ यह महफ़िल फ़ैमिली प्लान में है, और मुफ़्त ट्रायल ख़त्म हो गया है। ₹{inr} महीना भरकर फिर शुरू करें।',
    en: '⭐ This is part of the Mehfil Family plan, and the free trial has ended. Start it again for ₹{inr} a month.',
  },
  btnPayInr: { mr: '💳 ₹{inr} / महिना', hi: '💳 ₹{inr} / महीना', en: '💳 ₹{inr} / month' },
  btnPayUsd: { mr: '💳 ${usd} (परदेशातून)', hi: '💳 ${usd} (विदेश से)', en: '💳 ${usd} (abroad)' },
  payLink: {
    mr: '💳 हा लिंक उघडून भरा (UPI, कार्ड, नेट बँकिंग):\n{url}\n\nभरल्यावर मी इथे लगेच कळवीन. लिंक {days} दिवस चालेल.',
    hi: '💳 यह लिंक खोलकर भुगतान करें (UPI, कार्ड, नेट बैंकिंग):\n{url}\n\nभुगतान होते ही मैं यहाँ बताऊँगा। लिंक {days} दिन चलेगा।',
    en: "💳 Open this link to pay (UPI, card, net banking):\n{url}\n\nI'll tell you here as soon as it is paid. The link works for {days} days.",
  },
  payNotSetUp: {
    mr: 'माफ करा, आत्ता ऑनलाइन पेमेंट चालू नाही. थोड्या वेळाने प्रयत्न करा.',
    hi: 'माफ़ कीजिए, अभी ऑनलाइन भुगतान चालू नहीं है। थोड़ी देर बाद कोशिश करें।',
    en: 'Sorry, online payment is not available right now. Please try again later.',
  },
  payNoFamily: {
    mr: 'आधी कुटुंबात सामील व्हा ("कोड" पाठवा), मग प्लॅन घेता येईल.',
    hi: 'पहले परिवार से जुड़ें ("कोड" भेजें), फिर प्लान ले सकते हैं।',
    en: 'Join a family first (send "code"), then you can take the plan.',
  },
  payThanks: {
    mr: '🎉 धन्यवाद! पैसे मिळाले. फॅमिली प्लॅन {date} पर्यंत चालू आहे. 🙏',
    hi: '🎉 धन्यवाद! भुगतान मिल गया। फ़ैमिली प्लान {date} तक चालू है। 🙏',
    en: '🎉 Thank you! Payment received. The Family plan is on until {date}. 🙏',
  },
  payThanksFamily: {
    mr: '🎉 {name} यांनी मैफल फॅमिली प्लॅन घेतला! {date} पर्यंत सगळ्यांसाठी चालू.',
    hi: '🎉 {name} ने महफ़िल फ़ैमिली प्लान लिया! {date} तक सबके लिए चालू।',
    en: '🎉 {name} took the Mehfil Family plan! It is on for everyone until {date}.',
  },
  planEndsSoon: {
    mr: '⭐ मैफल फॅमिली प्लॅन {date} ला संपेल. आठवणी, कुटुंब कार्ड चालू ठेवण्यासाठी आत्ता भरा.',
    hi: '⭐ महफ़िल फ़ैमिली प्लान {date} को ख़त्म होगा। याद दिलाना और परिवार कार्ड चालू रखने के लिए अभी भरें।',
    en: '⭐ The Mehfil Family plan ends on {date}. Pay now to keep the reminders and family card going.',
  },
  aiLimit: {
    mr: 'आज आपण खूप गप्पा मारल्या! 😊 उद्या पुन्हा बोलूया. तोपर्यंत एखादा खेळ खेळूया?',
    hi: 'आज हमने बहुत बातें कीं! 😊 कल फिर बात करेंगे। तब तक कोई खेल खेलें?',
    en: "We've chatted a lot today! 😊 Let's talk again tomorrow. How about a game meanwhile?",
  },

  // --- privacy (Stage 6) ---
  menuPrivacy: { mr: '🔒 गोपनीयता', hi: '🔒 गोपनीयता', en: '🔒 Privacy' },
  privacySummary: {
    mr: '🔒 तुमची माहिती, सोप्या शब्दांत:\n• आम्ही ठेवतो: नाव, नंबर, भाषा, कुटुंब, गप्पा (30 दिवस), खेळांचे गुण, मूड, तुम्ही जपलेले आवाज, औषधं आणि डॉक्टरांचे सारांश.\n• कुटुंबाला दिसतं: मूड, छोट्या नोंदी, तुम्ही शेअर केलेलं. तुमच्या गप्पा कधीच नाहीत.\n• मदतीसाठी वापरतो: WhatsApp (Meta), Claude (Anthropic), Sarvam (आवाज), पेमेंटसाठी Razorpay.\n• माहिती विकत नाही, जाहिराती नाहीत.\n• सगळं पुसायचं असेल तर "माहिती पुसा" पाठवा.',
    hi: '🔒 आपकी जानकारी, आसान शब्दों में:\n• हम रखते हैं: नाम, नंबर, भाषा, परिवार, बातें (30 दिन), खेलों के अंक, मूड, आपकी सहेजी आवाज़ें, दवाइयाँ और डॉक्टर के सारांश।\n• परिवार देखता है: मूड, छोटे नोट, जो आपने शेयर किया। आपकी बातें कभी नहीं।\n• मदद के लिए: WhatsApp (Meta), Claude (Anthropic), Sarvam (आवाज़), भुगतान के लिए Razorpay।\n• जानकारी बेचते नहीं, विज्ञापन नहीं।\n• सब मिटाना हो तो "डेटा हटाओ" भेजें।',
    en: '🔒 Your data, in plain words:\n• We keep: your name, number, language, family, chats (30 days), game scores, mood, recordings you keep, medicines and doctor summaries.\n• Your family sees: your mood, short notes and what you share. Never your chats.\n• We use: WhatsApp (Meta), Claude (Anthropic), Sarvam (voice), and Razorpay for payments.\n• We never sell data and show no ads.\n• Send "DELETE MY DATA" to erase everything.',
  },
  privacyLink: {
    mr: 'पूर्ण धोरण: {url}',
    hi: 'पूरी नीति: {url}',
    en: 'Full policy: {url}',
  },

  // --- Year in Review (Stage 7) ---
  menuYear: { mr: '🎉 वर्षाचा आढावा', hi: '🎉 साल की झलक', en: '🎉 Year in Review' },
  menuYearDesc: {
    mr: 'आपल्या कुटुंबाची वर्षभराची मैफल',
    hi: 'परिवार की सालभर की महफ़िल',
    en: "Your family's year on Mehfil",
  },
  yearTitle: {
    mr: '🎉 {year} मधली आपल्या कुटुंबाची मैफल!',
    hi: '🎉 {year} में हमारे परिवार की महफ़िल!',
    en: "🎉 Our family's Mehfil in {year}!",
  },
  yearGames: {
    mr: '🎮 {games} खेळ खेळले, {points} गुण मिळवले.',
    hi: '🎮 {games} खेल खेले, {points} अंक जीते।',
    en: '🎮 {games} games played, {points} points won.',
  },
  yearTop: {
    mr: '🏆 वर्षाचे विजेते: {name} ({points} गुण)',
    hi: '🏆 साल के विजेता: {name} ({points} अंक)',
    en: '🏆 Champion of the year: {name} ({points} points)',
  },
  yearUkhane: {
    mr: '💍 {count} उखाणे घेतले.',
    hi: '💍 {count} उखाणे कहे।',
    en: '💍 {count} ukhane said.',
  },
  yearBestUkhana: {
    mr: '⭐ वर्षातला सर्वोत्तम उखाणा ({name}, {stars} ⭐):\n"{text}"',
    hi: '⭐ साल का सबसे अच्छा उखाणा ({name}, {stars} ⭐):\n"{text}"',
    en: '⭐ Best ukhana of the year ({name}, {stars} ⭐):\n"{text}"',
  },
  yearTreasure: {
    mr: '🧰 खजिन्यात {count} आठवणी जपल्या: ओव्या, गोष्टी, रेसिपी...',
    hi: '🧰 ख़ज़ाने में {count} यादें सहेजीं: गीत, कहानियाँ, रेसिपी...',
    en: '🧰 {count} memories kept in the treasure: songs, stories, recipes...',
  },
  yearLoved: {
    mr: '❤️ सगळ्यात आवडती: {name} यांची "{title}" ({hearts} ❤️)',
    hi: '❤️ सबसे पसंदीदा: {name} की "{title}" ({hearts} ❤️)',
    en: '❤️ Most loved: "{title}" by {name} ({hearts} ❤️)',
  },
  yearMemories: {
    mr: '📖 कुटुंबाच्या प्रश्नांना {count} आठवणींची उत्तरं.',
    hi: '📖 परिवार के सवालों पर {count} यादों के जवाब।',
    en: "📖 {count} memories shared in answer to the family's questions.",
  },
  yearRadio: {
    mr: '📻 मैफल रेडिओचे {count} भाग.',
    hi: '📻 महफ़िल रेडियो के {count} एपिसोड।',
    en: '📻 {count} episodes of Mehfil Radio.',
  },
  yearWari: {
    mr: '🚩 वारीत सगळ्यांनी मिळून {km} किमी चाललो.',
    hi: '🚩 वारी में सबने मिलकर {km} किमी चले।',
    en: '🚩 Together we walked {km} km on the Wari.',
  },
  yearWariLaps: {
    mr: '🙏 {laps} वेळा पंढरपूर गाठलं!',
    hi: '🙏 {laps} बार पंढरपुर पहुँचे!',
    en: '🙏 We reached Pandharpur {laps} times!',
  },
  yearYoga: {
    mr: '🧘 {count} वेळा योग केला.',
    hi: '🧘 {count} बार योग किया।',
    en: '🧘 Yoga done {count} times.',
  },
  yearClosing: {
    mr: 'इतक्या सुंदर वर्षाबद्दल धन्यवाद! 🙏 पुढचं वर्षही असंच आनंदाचं जावो. 🌼',
    hi: 'इतने सुंदर साल के लिए धन्यवाद! 🙏 अगला साल भी ऐसा ही ख़ुशियों भरा हो। 🌼',
    en: 'Thank you for such a lovely year! 🙏 May the next one be just as happy. 🌼',
  },
  yearEmpty: {
    mr: '🌱 {year} मध्ये आपली मैफल नुकतीच सुरू झाली. चला, पुढच्या वर्षासाठी खूप आठवणी जमवूया!',
    hi: '🌱 {year} में हमारी महफ़िल अभी शुरू हुई है। चलिए, अगले साल के लिए ढेर सारी यादें जुटाएँ!',
    en: "🌱 Our Mehfil only just began in {year}. Let's gather lots of memories for next year!",
  },
  yearSummary: {
    mr: '🎉 {year} मधल्या तुमच्या कुटुंबाच्या मैफलचा आढावा तयार आहे! पाहण्यासाठी "वर्ष" पाठवा.',
    hi: '🎉 {year} में आपके परिवार की महफ़िल की झलक तैयार है! देखने के लिए "साल" भेजें।',
    en: '🎉 Your family\'s {year} on Mehfil is ready! Send "year" to see it.',
  },
  btnYearWish: { mr: '💌 कुटुंबाला संदेश', hi: '💌 परिवार को संदेश', en: '💌 Message family' },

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
