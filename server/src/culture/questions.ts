import type { Language } from '../i18n/messages';

// The family question of the week: asked to an elder, and the answer (often a voice note)
// is shared with the family. Questions invite happy memories, never painful ones.
// A native speaker should check the Marathi and Hindi. New questions need a new unique id.

export interface FamilyQuestion {
  id: string;
  text: Record<Language, string>;
}

export const QUESTIONS: FamilyQuestion[] = [
  {
    id: 'q-first-job',
    text: {
      mr: 'तुमची पहिली नोकरी किंवा पहिलं काम कोणतं होतं? पहिला दिवस कसा होता?',
      hi: 'आपकी पहली नौकरी या पहला काम क्या था? पहला दिन कैसा था?',
      en: 'What was your first job or first work? How was your first day?',
    },
  },
  {
    id: 'q-childhood-game',
    text: {
      mr: 'लहानपणी तुम्ही कोणते खेळ खेळायचात? सगळ्यात आवडता कोणता?',
      hi: 'बचपन में आप कौन से खेल खेलते थे? सबसे पसंदीदा कौन सा था?',
      en: 'What games did you play as a child? Which was your favourite?',
    },
  },
  {
    id: 'q-wedding-day',
    text: {
      mr: 'तुमच्या लग्नाच्या दिवसाची एखादी गोड किंवा गमतीशीर आठवण सांगा.',
      hi: 'अपनी शादी के दिन की कोई प्यारी या मज़ेदार याद बताइए।',
      en: 'Tell us a sweet or funny memory from your wedding day.',
    },
  },
  {
    id: 'q-first-film',
    text: {
      mr: 'तुम्ही थिएटरमध्ये पाहिलेला पहिला सिनेमा कोणता? कोणासोबत गेला होतात?',
      hi: 'आपने थिएटर में पहली फ़िल्म कौन सी देखी थी? किसके साथ गए थे?',
      en: 'What was the first film you saw in a cinema hall? Who did you go with?',
    },
  },
  {
    id: 'q-signature-dish',
    text: {
      mr: 'तुमचा खास पदार्थ कोणता, जो सगळ्यांना आवडतो? तो कसा करता?',
      hi: 'आपका खास पकवान कौन सा है, जो सबको पसंद है? उसे कैसे बनाते हैं?',
      en: 'Which dish of yours does everyone love? How do you make it?',
    },
  },
  {
    id: 'q-school',
    text: {
      mr: 'तुमच्या शाळेची एखादी आठवण सांगा: आवडते शिक्षक, मित्र किंवा एखादी खोडी!',
      hi: 'अपने स्कूल की कोई याद बताइए: पसंदीदा टीचर, दोस्त या कोई शरारत!',
      en: 'Share a school memory: a favourite teacher, a friend, or some mischief!',
    },
  },
  {
    id: 'q-festival',
    text: {
      mr: 'लहानपणीचा तुमचा आवडता सण कोणता? घरी तो कसा साजरा व्हायचा?',
      hi: 'बचपन में आपका पसंदीदा त्योहार कौन सा था? घर में कैसे मनाया जाता था?',
      en: 'What was your favourite festival as a child? How did your family celebrate it?',
    },
  },
  {
    id: 'q-advice',
    text: {
      mr: 'नातवंडांना आयुष्यातला एक मोलाचा सल्ला द्यायचा असेल, तर तो कोणता?',
      hi: 'पोते-पोतियों को ज़िंदगी की एक कीमती सलाह देनी हो, तो वह क्या होगी?',
      en: 'If you could give your grandchildren one piece of life advice, what would it be?',
    },
  },
  {
    id: 'q-home-town',
    text: {
      mr: 'तुम्ही जिथे लहानाचे मोठे झालात, ते घर आणि गाव कसं होतं?',
      hi: 'जहाँ आप बड़े हुए, वह घर और गाँव या शहर कैसा था?',
      en: 'What was the home and town you grew up in like?',
    },
  },
  {
    id: 'q-first-salary',
    text: {
      mr: 'पहिल्या पगारातून तुम्ही काय घेतलं होतं?',
      hi: 'पहली तनख़्वाह से आपने क्या ख़रीदा था?',
      en: 'What did you buy with your first salary?',
    },
  },
  {
    id: 'q-favourite-song',
    text: {
      mr: 'तुमचं सगळ्यात आवडतं गाणं कोणतं, आणि ते का आवडतं? जमलं तर गाऊन पाठवा!',
      hi: 'आपका सबसे पसंदीदा गाना कौन सा है, और क्यों? हो सके तो गाकर भेजिए!',
      en: 'What is your all-time favourite song, and why? Sing a bit if you like!',
    },
  },
  {
    id: 'q-proud-moment',
    text: {
      mr: 'आयुष्यातला असा एक क्षण सांगा, ज्याचा तुम्हाला खूप अभिमान वाटतो.',
      hi: 'ज़िंदगी का ऐसा एक पल बताइए, जिस पर आपको बहुत गर्व है।',
      en: 'Tell us about a moment in your life you are very proud of.',
    },
  },
];

export const findQuestion = (id: string) => QUESTIONS.find((q) => q.id === id);
