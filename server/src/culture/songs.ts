import type { Language } from '../i18n/messages';

// Songs the bot can "sing" in Antakshari: only the well-known title or opening words,
// never full lyrics. Old favourites that elders know: film songs, bhavgeet, natya sangeet,
// abhang and lavani. A native speaker should check the list (spellings, and that each is
// a real, well-known song). To add one, give it a new unique id.
//
// The bot needs songs for many starting letters; when it has none for a letter, it gives
// up and the player wins the round.

export interface Song {
  id: string;
  /** The title as shown (Devanagari). */
  title: string;
  /** The same title in English letters, for people who chose English. */
  roman?: string;
}

const MR_SONGS: Song[] = [
  { id: 'mr-song-1', title: 'शुक्रतारा मंदवारा' },
  { id: 'mr-song-2', title: 'या चिमण्यांनो परत फिरा रे' },
  { id: 'mr-song-3', title: 'केतकीच्या बनी तिथे नाचला ग मोर' },
  { id: 'mr-song-4', title: 'गोमू संगतीनं माझ्या तू येशील का' },
  { id: 'mr-song-5', title: 'मी डोलकर डोलकर दर्याचा राजा' },
  { id: 'mr-song-6', title: 'दिवस तुझे हे फुलायचे' },
  { id: 'mr-song-7', title: 'तुझे गीत गाण्यासाठी सूर लावू दे' },
  { id: 'mr-song-8', title: 'लाजून हासणे अन् हासून ते पहाणे' },
  { id: 'mr-song-9', title: 'नाच रे मोरा आंब्याच्या वनात' },
  { id: 'mr-song-10', title: 'अरे संसार संसार' },
  { id: 'mr-song-11', title: 'आकाशी झेप घे रे पाखरा' },
  { id: 'mr-song-12', title: 'ऐरणीच्या देवा तुला ठिणगी ठिणगी वाहू दे' },
  { id: 'mr-song-13', title: 'प्रेमा काय देऊ तुला' },
  { id: 'mr-song-14', title: 'पप्पा सांगा कुणाचे' },
  { id: 'mr-song-15', title: 'बगळ्यांची माळ फुले अजुनि अंबरात' },
  { id: 'mr-song-16', title: 'विठू माऊली तू माऊली जगाची' },
  { id: 'mr-song-17', title: 'जय जय महाराष्ट्र माझा' },
  { id: 'mr-song-18', title: 'चांदण्यात फिरताना माझा धरलास हात' },
  { id: 'mr-song-19', title: 'सांज ये गोकुळी सावळी सावळी' },
  { id: 'mr-song-20', title: 'हे सुरांनो चंद्र व्हा' },
  { id: 'mr-song-21', title: 'राजसा जवळी जरा बसा' },
  { id: 'mr-song-22', title: 'घननीळा लडिवाळा' },
  { id: 'mr-song-23', title: 'देहाची तिजोरी भक्तीचाच ठेवा' },
  { id: 'mr-song-24', title: 'मोगरा फुलला' },
  { id: 'mr-song-25', title: 'कानडा राजा पंढरीचा' },
  { id: 'mr-song-26', title: 'सुखकर्ता दुखहर्ता वार्ता विघ्नाची' },
  { id: 'mr-song-27', title: 'ने मजसी ने परत मातृभूमीला' },
  { id: 'mr-song-28', title: 'बाळा जो जो रे' },
  { id: 'mr-song-29', title: 'धुंदी कळ्यांना धुंदी फुलांना' },
  { id: 'mr-song-30', title: 'श्रावणात घन निळा बरसला' },
  { id: 'mr-song-31', title: 'माझे माहेर पंढरी' },
  { id: 'mr-song-32', title: 'रुणुझुणु रुणुझुणु रे भ्रमरा' },
  { id: 'mr-song-33', title: 'या रावजी बसा भावजी' },
  { id: 'mr-song-34', title: 'ज्ञानियांचा राजा गुरु महाराव' },
];

const HI_SONGS: Song[] = [
  { id: 'hi-song-1', title: 'लग जा गले', roman: 'Lag ja gale' },
  { id: 'hi-song-2', title: 'आज फिर जीने की तमन्ना है', roman: 'Aaj phir jeene ki tamanna hai' },
  { id: 'hi-song-3', title: 'ऐ मेरे वतन के लोगो', roman: 'Aye mere watan ke logo' },
  { id: 'hi-song-4', title: 'अभी ना जाओ छोड़ कर', roman: 'Abhi na jao chhod kar' },
  { id: 'hi-song-5', title: 'कभी कभी मेरे दिल में', roman: 'Kabhi kabhi mere dil mein' },
  { id: 'hi-song-6', title: 'क्या हुआ तेरा वादा', roman: 'Kya hua tera wada' },
  { id: 'hi-song-7', title: 'कोरा कागज़ था ये मन मेरा', roman: 'Kora kagaz tha ye man mera' },
  { id: 'hi-song-8', title: 'गाता रहे मेरा दिल', roman: 'Gaata rahe mera dil' },
  { id: 'hi-song-9', title: 'गुलाबी आँखें जो तेरी देखी', roman: 'Gulabi aankhen jo teri dekhi' },
  {
    id: 'hi-song-10',
    title: 'चलते चलते यूँ ही कोई मिल गया था',
    roman: 'Chalte chalte yunhi koi mil gaya tha',
  },
  { id: 'hi-song-11', title: 'चौदहवीं का चाँद हो', roman: 'Chaudhvin ka chand ho' },
  { id: 'hi-song-12', title: 'चिट्ठी आई है', roman: 'Chitthi aayi hai' },
  { id: 'hi-song-13', title: 'जीना यहाँ मरना यहाँ', roman: 'Jeena yahan marna yahan' },
  { id: 'hi-song-14', title: 'ज़िंदगी के सफ़र में', roman: 'Zindagi ke safar mein' },
  { id: 'hi-song-15', title: 'जाने कहाँ गए वो दिन', roman: 'Jaane kahan gaye woh din' },
  { id: 'hi-song-16', title: 'तेरे मेरे सपने अब एक रंग हैं', roman: 'Tere mere sapne ab ek rang hain' },
  { id: 'hi-song-17', title: 'तुम जो मिल गए हो', roman: 'Tum jo mil gaye ho' },
  { id: 'hi-song-18', title: 'तू जहाँ जहाँ चलेगा', roman: 'Tu jahan jahan chalega' },
  { id: 'hi-song-19', title: 'दिल का भंवर करे पुकार', roman: 'Dil ka bhanwar kare pukar' },
  { id: 'hi-song-20', title: 'दम मारो दम', roman: 'Dum maro dum' },
  {
    id: 'hi-song-21',
    title: 'ना ना करते प्यार तुम्हीं से कर बैठे',
    roman: 'Na na karte pyar tumhi se kar baithe',
  },
  { id: 'hi-song-22', title: 'नीले नीले अंबर पर', roman: 'Neele neele ambar par' },
  { id: 'hi-song-23', title: 'पल पल दिल के पास', roman: 'Pal pal dil ke paas' },
  { id: 'hi-song-24', title: 'प्यार हुआ इकरार हुआ', roman: 'Pyar hua iqraar hua' },
  { id: 'hi-song-25', title: 'पिया तोसे नैना लागे रे', roman: 'Piya tose naina laage re' },
  { id: 'hi-song-26', title: 'बड़े अच्छे लगते हैं', roman: 'Bade achhe lagte hain' },
  { id: 'hi-song-27', title: 'बाबूजी धीरे चलना', roman: 'Babuji dheere chalna' },
  { id: 'hi-song-28', title: 'बहारों फूल बरसाओ', roman: 'Baharon phool barsao' },
  { id: 'hi-song-29', title: 'मेरे सपनों की रानी', roman: 'Mere sapnon ki rani' },
  { id: 'hi-song-30', title: 'मेरा जूता है जापानी', roman: 'Mera joota hai Japani' },
  {
    id: 'hi-song-31',
    title: 'मैं ज़िंदगी का साथ निभाता चला गया',
    roman: 'Main zindagi ka saath nibhata chala gaya',
  },
  { id: 'hi-song-32', title: 'ये शाम मस्तानी', roman: 'Yeh shaam mastani' },
  { id: 'hi-song-33', title: 'ये दोस्ती हम नहीं तोड़ेंगे', roman: 'Yeh dosti hum nahin todenge' },
  { id: 'hi-song-34', title: 'याद किया दिल ने कहाँ हो तुम', roman: 'Yaad kiya dil ne kahan ho tum' },
  { id: 'hi-song-35', title: 'रूप तेरा मस्ताना', roman: 'Roop tera mastana' },
  { id: 'hi-song-36', title: 'रिमझिम गिरे सावन', roman: 'Rimjhim gire sawan' },
  { id: 'hi-song-37', title: 'लिखे जो ख़त तुझे', roman: 'Likhe jo khat tujhe' },
  { id: 'hi-song-38', title: 'वो शाम कुछ अजीब थी', roman: 'Woh shaam kuch ajeeb thi' },
  {
    id: 'hi-song-39',
    title: 'वादा करो नहीं छोड़ोगे तुम मेरा साथ',
    roman: 'Wada karo nahin chhodoge tum mera saath',
  },
  {
    id: 'hi-song-40',
    title: 'सुहाना सफ़र और ये मौसम हसीं',
    roman: 'Suhana safar aur yeh mausam haseen',
  },
  { id: 'hi-song-41', title: 'सावन का महीना पवन करे सोर', roman: 'Sawan ka mahina pawan kare sor' },
  { id: 'hi-song-42', title: 'होठों से छू लो तुम', roman: 'Hothon se chhu lo tum' },
  { id: 'hi-song-43', title: 'है अपना दिल तो आवारा', roman: 'Hai apna dil to awara' },
  { id: 'hi-song-44', title: 'हम दोनों दो प्रेमी', roman: 'Hum dono do premi' },
  { id: 'hi-song-45', title: 'खोया खोया चाँद', roman: 'Khoya khoya chand' },
  { id: 'hi-song-46', title: 'फूलों के रंग से', roman: 'Phoolon ke rang se' },
];

/** People who chose English get the Hindi songs, written in English letters. */
export const SONGS: Record<Language, Song[]> = { mr: MR_SONGS, hi: HI_SONGS, en: HI_SONGS };

/** The title as this person sees it. */
export function songTitle(song: Song, language: Language): string {
  return language === 'en' && song.roman ? song.roman : song.title;
}
