import type { Language } from '../i18n/messages';
// Riddles and proverbs, the two question-and-answer games.
export type QuizKind = 'kodi' | 'mhani';

// Culture packs: riddles (kodi / paheli) and proverbs (mhani / kahavat) for each language.
// These are well-known classics, but a native speaker must check every item before
// real users see it. To add an item, give it a new unique id; never reuse an old id.
//
// `answers` are the spellings accepted as correct (Devanagari and romanised; voice
// transcripts can come in either). `display` is what is shown when the answer is revealed.

export interface GameItem {
  id: string;
  question: string;
  answers: string[];
  display: string;
}

const MR_KODI: GameItem[] = [
  {
    id: 'mr-kodi-1',
    question: 'असा कोणता प्राणी आहे जो आपलं घर पाठीवर घेऊन फिरतो?',
    answers: ['गोगलगाय', 'गोगलगाई', 'gogalgay', 'snail', 'कासव', 'kasav', 'tortoise'],
    display: 'गोगलगाय (किंवा कासव)',
  },
  {
    id: 'mr-kodi-2',
    question: 'एक ताट मोत्यांनी भरलेलं, सगळ्यांच्या डोक्यावर उलटं धरलेलं. काय?',
    answers: ['आकाश', 'आभाळ', 'akash', 'aabhal', 'sky'],
    display: 'आकाश',
  },
  {
    id: 'mr-kodi-3',
    question: 'दिवसा झोपतो, रात्री जागतो आणि उलटा लटकतो. कोण?',
    answers: ['वटवाघूळ', 'वटवाघुळ', 'वटवाघळ', 'vatvaghul', 'bat'],
    display: 'वटवाघूळ',
  },
  {
    id: 'mr-kodi-4',
    question: 'बाहेरून हिरवी पेटी, आत लाल महाल, आणि महालात काळे शिपाई. काय?',
    answers: ['कलिंगड', 'kalingad', 'watermelon'],
    display: 'कलिंगड',
  },
  {
    id: 'mr-kodi-5',
    question: 'जितकं जास्त खणाल, तितकं ते मोठं होतं. काय?',
    answers: ['खड्डा', 'khadda', 'hole'],
    display: 'खड्डा',
  },
  {
    id: 'mr-kodi-6',
    question: 'दात आहेत पण कधीच चावत नाही. काय?',
    answers: ['कंगवा', 'फणी', 'kangva', 'fani', 'comb'],
    display: 'कंगवा (फणी)',
  },
  {
    id: 'mr-kodi-7',
    question: 'खायला दिलं तर जगते, पाणी दिलं तर मरते. काय?',
    answers: ['आग', 'अग्नी', 'विस्तव', 'aag', 'fire'],
    display: 'आग',
  },
  {
    id: 'mr-kodi-8',
    question: 'एक डोळा आहे पण काहीच दिसत नाही. काय?',
    answers: ['सुई', 'सुईचा', 'sui', 'needle'],
    display: 'सुई',
  },
  {
    id: 'mr-kodi-9',
    question: 'तेल पितो, वात खातो आणि घरभर उजेड देतो. कोण?',
    answers: ['दिवा', 'पणती', 'समई', 'diva', 'panati', 'lamp'],
    display: 'दिवा (पणती)',
  },
  {
    id: 'mr-kodi-10',
    question: 'गळा आहे पण डोकं नाही, बाह्या आहेत पण हात नाहीत. काय?',
    answers: ['सदरा', 'शर्ट', 'कुडता', 'झबला', 'sadara', 'shirt', 'kurta'],
    display: 'सदरा (शर्ट)',
  },
];

const MR_MHANI: GameItem[] = [
  {
    id: 'mr-mhan-1',
    question: 'नाचता येईना, …',
    answers: ['अंगण वाकडे'],
    display: 'नाचता येईना, अंगण वाकडे',
  },
  { id: 'mr-mhan-2', question: 'थेंबे थेंबे …', answers: ['तळे साचे'], display: 'थेंबे थेंबे तळे साचे' },
  { id: 'mr-mhan-3', question: 'दुरून डोंगर …', answers: ['साजरे'], display: 'दुरून डोंगर साजरे' },
  {
    id: 'mr-mhan-4',
    question: 'उथळ पाण्याला …',
    answers: ['खळखळाट फार'],
    display: 'उथळ पाण्याला खळखळाट फार',
  },
  {
    id: 'mr-mhan-5',
    question: 'गाढवाला …',
    answers: ['गुळाची चव काय'],
    display: 'गाढवाला गुळाची चव काय?',
  },
  {
    id: 'mr-mhan-6',
    question: 'आपला तो बाब्या, …',
    answers: ['दुसऱ्याचं ते कार्टं', 'दुसऱ्याचे ते कार्टे'],
    display: 'आपला तो बाब्या, दुसऱ्याचं ते कार्टं',
  },
  {
    id: 'mr-mhan-7',
    question: 'ऐकावे जनाचे, …',
    answers: ['करावे मनाचे'],
    display: 'ऐकावे जनाचे, करावे मनाचे',
  },
  { id: 'mr-mhan-8', question: 'पळसाला पाने …', answers: ['तीनच'], display: 'पळसाला पाने तीनच' },
  { id: 'mr-mhan-9', question: 'अति तिथे …', answers: ['माती'], display: 'अति तिथे माती' },
  {
    id: 'mr-mhan-10',
    question: 'हातच्या काकणाला …',
    answers: ['आरसा कशाला'],
    display: 'हातच्या काकणाला आरसा कशाला?',
  },
  { id: 'mr-mhan-11', question: 'बळी तो …', answers: ['कान पिळी'], display: 'बळी तो कान पिळी' },
  { id: 'mr-mhan-12', question: 'कामापुरता …', answers: ['मामा'], display: 'कामापुरता मामा' },
];

const HI_KODI: GameItem[] = [
  {
    id: 'hi-kodi-1',
    question: 'एक थाल मोतियों से भरा, सबके सिर पर औंधा धरा। क्या?',
    answers: ['आसमान', 'आकाश', 'asman', 'aasman', 'akash', 'sky'],
    display: 'आसमान',
  },
  {
    id: 'hi-kodi-2',
    question: 'दिन में सोता, रात में जागता और उल्टा लटकता। कौन?',
    answers: ['चमगादड़', 'चमगादड', 'chamgadad', 'bat'],
    display: 'चमगादड़',
  },
  {
    id: 'hi-kodi-3',
    question: 'दाँत हैं पर कभी काटता नहीं। क्या?',
    answers: ['कंघा', 'कंघी', 'kangha', 'kanghi', 'comb'],
    display: 'कंघा',
  },
  {
    id: 'hi-kodi-4',
    question: 'जितना खोदो, उतना बड़ा होता जाए। क्या?',
    answers: ['गड्ढा', 'गढ्ढा', 'gaddha', 'hole'],
    display: 'गड्ढा',
  },
  {
    id: 'hi-kodi-5',
    question: 'एक आँख है पर देख नहीं सकती। क्या?',
    answers: ['सुई', 'sui', 'needle'],
    display: 'सुई',
  },
  {
    id: 'hi-kodi-6',
    question: 'खाना दो तो जीती है, पानी दो तो मर जाती है। क्या?',
    answers: ['आग', 'अग्नि', 'aag', 'fire'],
    display: 'आग',
  },
];

const HI_MHANI: GameItem[] = [
  {
    id: 'hi-mhan-1',
    question: 'नाच न जाने, …',
    answers: ['आँगन टेढ़ा', 'आंगन टेढ़ा'],
    display: 'नाच न जाने, आँगन टेढ़ा',
  },
  {
    id: 'hi-mhan-2',
    question: 'बंदर क्या जाने …',
    answers: ['अदरक का स्वाद'],
    display: 'बंदर क्या जाने अदरक का स्वाद',
  },
  { id: 'hi-mhan-3', question: 'दूर के ढोल …', answers: ['सुहावने'], display: 'दूर के ढोल सुहावने' },
  {
    id: 'hi-mhan-4',
    question: 'जैसी करनी, …',
    answers: ['वैसी भरनी'],
    display: 'जैसी करनी, वैसी भरनी',
  },
  {
    id: 'hi-mhan-5',
    question: 'बूँद-बूँद से …',
    answers: ['घड़ा भरता है', 'सागर भरता है'],
    display: 'बूँद-बूँद से घड़ा भरता है',
  },
  {
    id: 'hi-mhan-6',
    question: 'अब पछताए होत क्या, …',
    answers: ['जब चिड़िया चुग गई खेत'],
    display: 'अब पछताए होत क्या, जब चिड़िया चुग गई खेत',
  },
];

const EN_KODI: GameItem[] = [
  {
    id: 'en-kodi-1',
    question: 'What has hands but cannot clap?',
    answers: ['clock', 'watch'],
    display: 'A clock',
  },
  {
    id: 'en-kodi-2',
    question: 'What has teeth but never bites?',
    answers: ['comb'],
    display: 'A comb',
  },
  {
    id: 'en-kodi-3',
    question: 'The more you take, the more you leave behind. What are they?',
    answers: ['footsteps', 'steps', 'footprints'],
    display: 'Footsteps',
  },
  {
    id: 'en-kodi-4',
    question: 'What gets wetter the more it dries?',
    answers: ['towel'],
    display: 'A towel',
  },
  {
    id: 'en-kodi-5',
    question: 'What has one eye but cannot see?',
    answers: ['needle'],
    display: 'A needle',
  },
];

const EN_MHANI: GameItem[] = [
  {
    id: 'en-mhan-1',
    question: 'An apple a day …',
    answers: ['keeps the doctor away'],
    display: 'An apple a day keeps the doctor away',
  },
  {
    id: 'en-mhan-2',
    question: 'Better late …',
    answers: ['than never'],
    display: 'Better late than never',
  },
  {
    id: 'en-mhan-3',
    question: 'Every cloud has …',
    answers: ['a silver lining', 'silver lining'],
    display: 'Every cloud has a silver lining',
  },
  {
    id: 'en-mhan-4',
    question: "Where there's a will, …",
    answers: ["there's a way", 'there is a way'],
    display: "Where there's a will, there's a way",
  },
  {
    id: 'en-mhan-5',
    question: 'Slow and steady …',
    answers: ['wins the race'],
    display: 'Slow and steady wins the race',
  },
];

export const CONTENT: Record<Language, Record<QuizKind, GameItem[]>> = {
  mr: { kodi: MR_KODI, mhani: MR_MHANI },
  hi: { kodi: HI_KODI, mhani: HI_MHANI },
  en: { kodi: EN_KODI, mhani: EN_MHANI },
};

const BY_ID = new Map(
  Object.values(CONTENT).flatMap((packs) =>
    Object.values(packs)
      .flat()
      .map((item) => [item.id, item]),
  ),
);

export const findItem = (id: string): GameItem | undefined => BY_ID.get(id);
