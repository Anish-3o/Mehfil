// Fixed bot messages in each language. Marathi and Hindi must be checked by a native
// speaker before real users see them (see MEHFIL_PLAN.md, "Rules and risks").

export type Language = 'mr' | 'hi' | 'en';

const MESSAGES = {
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
} satisfies Record<string, Record<Language, string>>;

export type MessageKey = keyof typeof MESSAGES;

export function t(language: Language, key: MessageKey): string {
  return MESSAGES[key][language];
}
