import type { Language } from '../i18n/messages';

// 5-minute yoga and pranayam, sitting on a chair or holding its back: gentle movements an
// elder can do at home. One routine a day, in turn. No fast breathing (kapalbhati) or deep
// bends, which are risky with high BP, a weak back or after surgery. A yoga teacher and a
// native speaker should check these before real users see them.

export interface YogaRoutine {
  id: string;
  title: Record<Language, string>;
  steps: Record<Language, string>[];
}

const s = (mr: string, hi: string, en: string) => ({ mr, hi, en });

export const YOGA_ROUTINES: YogaRoutine[] = [
  {
    id: 'wake-up',
    title: s('सकाळची जाग', 'सुबह की ताज़गी', 'Morning wake-up'),
    steps: [
      s(
        'खुर्चीत ताठ बसा, पाय जमिनीवर. ३ वेळा हळू, खोल श्वास घ्या.',
        'कुर्सी पर सीधे बैठें, पैर ज़मीन पर। ३ बार धीरे, गहरी साँस लें।',
        'Sit up straight on a chair, feet flat. Take 3 slow, deep breaths.',
      ),
      s(
        'मान हळूच डावीकडे, मग उजवीकडे वळवा. ५ वेळा.',
        'गर्दन धीरे से बाएँ, फिर दाएँ घुमाएँ। ५ बार।',
        'Slowly turn your head left, then right. 5 times.',
      ),
      s(
        'खांदे मागच्या बाजूला गोल फिरवा. १० वेळा.',
        'कंधों को पीछे की ओर गोल घुमाएँ। १० बार।',
        'Roll your shoulders backwards. 10 times.',
      ),
      s(
        'मुठी उघडा-बंद करा, मग मनगटं गोल फिरवा. १० वेळा.',
        'मुट्ठी खोलें-बंद करें, फिर कलाइयाँ गोल घुमाएँ। १० बार।',
        'Open and close your fists, then circle your wrists. 10 times.',
      ),
      s(
        'एक एक पाय थोडा उचलून घोटा गोल फिरवा. १० वेळा.',
        'एक-एक पैर थोड़ा उठाकर टखना गोल घुमाएँ। १० बार।',
        'Lift one foot a little and circle the ankle. 10 times each.',
      ),
      s(
        'अनुलोम-विलोम: एका नाकपुडीने श्वास घ्या, दुसरीने सोडा. ५ फेऱ्या, हळू.',
        'अनुलोम-विलोम: एक नथुने से साँस लें, दूसरे से छोड़ें। ५ बार, धीरे।',
        'Anulom-vilom: breathe in through one nostril, out through the other. 5 rounds, slowly.',
      ),
      s(
        'डोळे मिटून शांत बसा, हसा, ३ श्वास. 🙂',
        'आँखें बंद करके शांत बैठें, मुस्कुराएँ, ३ साँसें। 🙂',
        'Close your eyes, sit quietly, smile, 3 breaths. 🙂',
      ),
    ],
  },
  {
    id: 'pranayam',
    title: s('प्राणायाम', 'प्राणायाम', 'Pranayam'),
    steps: [
      s(
        'ताठ बसा, हात मांडीवर. पोटाने हळू श्वास घ्या आणि सोडा. १० वेळा.',
        'सीधे बैठें, हाथ जाँघों पर। पेट से धीरे साँस लें और छोड़ें। १० बार।',
        'Sit straight, hands on your thighs. Breathe slowly into your belly and out. 10 times.',
      ),
      s(
        'श्वास ४ आकडे मोजत घ्या, ६ आकडे मोजत सोडा. ५ वेळा.',
        'साँस ४ गिनती तक लें, ६ गिनती तक छोड़ें। ५ बार।',
        'Breathe in counting to 4, out counting to 6. 5 times.',
      ),
      s(
        'भ्रामरी: कान बंद करा, श्वास सोडताना भुंग्यासारखा "म्म्म" आवाज करा. ५ वेळा.',
        'भ्रामरी: कान बंद करें, साँस छोड़ते हुए भौंरे जैसी "म्म्म" आवाज़ करें। ५ बार।',
        'Bhramari: close your ears and hum "mmm" like a bee as you breathe out. 5 times.',
      ),
      s(
        'अनुलोम-विलोम: ७ फेऱ्या, अगदी हळू.',
        'अनुलोम-विलोम: ७ बार, बहुत धीरे।',
        'Anulom-vilom: 7 rounds, very slowly.',
      ),
      s(
        'तीन वेळा "ॐ" म्हणा, आवाज हळूहळू विरू द्या. 🙏',
        'तीन बार "ॐ" बोलें, आवाज़ धीरे-धीरे थमने दें। 🙏',
        'Chant "Om" three times, letting the sound fade slowly. 🙏',
      ),
    ],
  },
  {
    id: 'stretch',
    title: s('हलका ताण', 'हल्का खिंचाव', 'Gentle stretch'),
    steps: [
      s(
        'दोन्ही हात वर करा, बोटं गुंफून ताणा, श्वास घ्या; हात खाली, श्वास सोडा. ५ वेळा.',
        'दोनों हाथ ऊपर करें, उँगलियाँ फँसाकर खींचें, साँस लें; हाथ नीचे, साँस छोड़ें। ५ बार।',
        'Raise both arms, interlace your fingers and stretch, breathing in; lower them, breathing out. 5 times.',
      ),
      s(
        'बसल्या बसल्या एका बाजूला हळू वाका, मग दुसऱ्या. ५ वेळा.',
        'बैठे-बैठे एक तरफ़ धीरे झुकें, फिर दूसरी तरफ़। ५ बार।',
        'Seated, bend gently to one side, then the other. 5 times.',
      ),
      s(
        'खुर्चीत बसून कमरेतून हळू डावीकडे वळा, ३ श्वास थांबा; मग उजवीकडे.',
        'कुर्सी पर बैठकर कमर से धीरे बाएँ मुड़ें, ३ साँस रुकें; फिर दाएँ।',
        'Seated, turn gently from the waist to the left, hold for 3 breaths; then the right.',
      ),
      s(
        'बसल्या बसल्या एक एक गुडघा वर उचला. १० वेळा.',
        'बैठे-बैठे एक-एक घुटना ऊपर उठाएँ। १० बार।',
        'Seated, lift one knee at a time. 10 times.',
      ),
      s(
        'टाचा आणि चवडे आळीपाळीने उचला. १० वेळा.',
        'एड़ी और पंजे बारी-बारी से उठाएँ। १० बार।',
        'Lift your heels, then your toes, in turn. 10 times.',
      ),
      s(
        'हात जोडून नमस्कार करा, ३ शांत श्वास. 🙏',
        'हाथ जोड़कर नमस्कार करें, ३ शांत साँसें। 🙏',
        'Join your hands in namaskar, 3 calm breaths. 🙏',
      ),
    ],
  },
  {
    id: 'legs',
    title: s('पाय मजबूत', 'मज़बूत पैर', 'Strong legs'),
    steps: [
      s(
        'खुर्चीची पाठ धरून उभे राहा. चवड्यांवर उभे राहा आणि खाली या. १० वेळा.',
        'कुर्सी की पीठ पकड़कर खड़े हों। पंजों पर उठें और नीचे आएँ। १० बार।',
        'Stand holding the back of a chair. Rise onto your toes and come down. 10 times.',
      ),
      s(
        'खुर्ची धरून जागेवरच चाला. २० पावलं.',
        'कुर्सी पकड़कर जगह पर ही चलें। २० कदम।',
        'Holding the chair, march on the spot. 20 steps.',
      ),
      s(
        'खुर्ची धरून एक पाय बाजूला हळू उचला. प्रत्येकी ५ वेळा.',
        'कुर्सी पकड़कर एक पैर बगल में धीरे उठाएँ। हर पैर ५ बार।',
        'Holding the chair, lift one leg slowly out to the side. 5 times each.',
      ),
      s(
        'खुर्चीत बसा आणि उठा, हाताचा आधार घेतला तरी चालेल. ५ वेळा.',
        'कुर्सी पर बैठें और उठें, हाथ का सहारा ले सकते हैं। ५ बार।',
        'Sit down on the chair and stand up, using your hands if needed. 5 times.',
      ),
      s(
        'बसून पाय पुढे सरळ करा, चवडे आपल्याकडे ओढा. प्रत्येकी ३ श्वास.',
        'बैठकर पैर आगे सीधा करें, पंजे अपनी ओर खींचें। हर पैर ३ साँस।',
        'Seated, stretch one leg out and pull your toes towards you. 3 breaths each.',
      ),
      s(
        'शांत बसा, ३ खोल श्वास. शाब्बास! 🙂',
        'शांत बैठें, ३ गहरी साँसें। शाबाश! 🙂',
        'Sit quietly, 3 deep breaths. Well done! 🙂',
      ),
    ],
  },
];
