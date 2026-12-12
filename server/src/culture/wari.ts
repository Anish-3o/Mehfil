import type { Language } from '../i18n/messages';

// Virtual Wari: the family's daily walks add up as if walking with Sant Dnyaneshwar
// Maharaj's palkhi from Alandi to Pandharpur. Distances are approximate (about 250 km in
// all), for fun, not a map. A native speaker should check the names and notes; treat the
// Wari with respect (see MEHFIL_PLAN.md, "Rules and risks").

export interface WariStop {
  km: number; // from Alandi
  name: Record<Language, string>;
  /** A short line said on arriving, for some stops. */
  note?: Record<Language, string>;
}

export const WARI_STOPS: WariStop[] = [
  {
    km: 0,
    name: { mr: 'आळंदी', hi: 'आलंदी', en: 'Alandi' },
    note: {
      mr: 'माऊलींच्या समाधीचं दर्शन घेऊन वारी सुरू! 🚩',
      hi: 'माऊली की समाधि के दर्शन के साथ वारी शुरू! 🚩',
      en: "The Wari begins with darshan at Mauli's samadhi! 🚩",
    },
  },
  {
    km: 22,
    name: { mr: 'पुणे', hi: 'पुणे', en: 'Pune' },
    note: {
      mr: 'पुण्यात माऊली आणि तुकोबांच्या पालख्या भेटतात. 🙏',
      hi: 'पुणे में माऊली और तुकोबा की पालकियाँ मिलती हैं। 🙏',
      en: "In Pune, Mauli's and Tukoba's palkhis meet. 🙏",
    },
  },
  {
    km: 54,
    name: { mr: 'सासवड', hi: 'सासवड', en: 'Saswad' },
    note: {
      mr: 'दिवे घाटाचा चढ पार केलात! 💪',
      hi: 'दिवे घाट की चढ़ाई पार कर ली! 💪',
      en: 'You crossed the climb of Dive Ghat! 💪',
    },
  },
  {
    km: 72,
    name: { mr: 'जेजुरी', hi: 'जेजुरी', en: 'Jejuri' },
    note: {
      mr: 'खंडोबाची जेजुरी, भंडाऱ्याची उधळण! 💛',
      hi: 'खंडोबा की जेजुरी, हल्दी भंडारे की बौछार! 💛',
      en: "Khandoba's Jejuri, showers of yellow bhandara! 💛",
    },
  },
  { km: 90, name: { mr: 'वाल्हे', hi: 'वाल्हे', en: 'Valhe' } },
  {
    km: 108,
    name: { mr: 'लोणंद', hi: 'लोणंद', en: 'Lonand' },
    note: {
      mr: 'नीरा नदीवर माऊलींच्या पादुकांचं स्नान होतं. 🌊',
      hi: 'नीरा नदी में माऊली की पादुकाओं का स्नान होता है। 🌊',
      en: "Mauli's padukas are bathed in the Nira river. 🌊",
    },
  },
  {
    km: 116,
    name: { mr: 'तरडगाव', hi: 'तरडगाव', en: 'Taradgaon' },
    note: {
      mr: 'चांदोबाचा लिंब: पहिलं उभं रिंगण! 🐎',
      hi: 'चांदोबा का लिंब: पहला खड़ा रिंगण! 🐎',
      en: 'Chandobacha Limb: the first standing ringan! 🐎',
    },
  },
  { km: 136, name: { mr: 'फलटण', hi: 'फलटण', en: 'Phaltan' } },
  { km: 154, name: { mr: 'बरड', hi: 'बरड', en: 'Barad' } },
  { km: 174, name: { mr: 'नातेपुते', hi: 'नातेपुते', en: 'Natepute' } },
  {
    km: 188,
    name: { mr: 'माळशिरस', hi: 'माळशिरस', en: 'Malshiras' },
    note: {
      mr: 'पुरंदावडेचं गोल रिंगण, अश्वांची धाव! 🐎',
      hi: 'पुरंदावडे का गोल रिंगण, घोड़ों की दौड़! 🐎',
      en: 'The round ringan at Purandawade, the horses run! 🐎',
    },
  },
  { km: 206, name: { mr: 'वेळापूर', hi: 'वेळापूर', en: 'Velapur' } },
  { km: 220, name: { mr: 'भंडीशेगाव', hi: 'भंडीशेगाव', en: 'Bhandishegaon' } },
  {
    km: 236,
    name: { mr: 'वाखरी', hi: 'वाखरी', en: 'Wakhari' },
    note: {
      mr: 'सगळ्या पालख्या वाखरीत एकत्र. उद्या पंढरी! 🚩',
      hi: 'सारी पालकियाँ वाखरी में एक साथ। कल पंढरी! 🚩',
      en: 'All the palkhis gather at Wakhari. Pandharpur tomorrow! 🚩',
    },
  },
  {
    km: 248,
    name: { mr: 'पंढरपूर', hi: 'पंढरपुर', en: 'Pandharpur' },
    note: {
      mr: 'विठ्ठल विठ्ठल! पंढरीत पोहोचलात. विठुरायाचं दर्शन! 🙏🚩',
      hi: 'विट्ठल विट्ठल! पंढरपुर पहुँच गए। विठोबा के दर्शन! 🙏🚩',
      en: 'Vitthal Vitthal! You reached Pandharpur. Darshan of Vithoba! 🙏🚩',
    },
  },
];

/** The whole route, Alandi to Pandharpur. */
export const WARI_KM = WARI_STOPS[WARI_STOPS.length - 1].km;
