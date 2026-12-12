import type { Language } from '../i18n/messages';

// The festival calendar: on these days everyone gets a greeting with something to do
// together. Festival dates follow the lunar calendar and change every year, so each has its
// dates written out; add next years' dates here (check a Marathi panchang such as
// Kalnirnay; sources sometimes differ by a day). A native speaker should check the words.

export interface FestivalActivity {
  command: string; // a "cmd:" command, e.g. 'recipe'
  label: Record<Language, string>; // button title, at most 20 characters
}

export interface Festival {
  id: string;
  /** IST days, "2027-04-07". */
  dates: string[];
  greeting: Record<Language, string>;
  activities: FestivalActivity[];
}

const a = (command: string, mr: string, hi: string, en: string): FestivalActivity => ({
  command,
  label: { mr, hi, en },
});
const WISH = a('message', '💌 शुभेच्छा पाठवा', '💌 शुभकामना भेजें', '💌 Send wishes');

export const FESTIVALS: Festival[] = [
  {
    id: 'sankranti',
    dates: ['2027-01-15', '2028-01-14'],
    greeting: {
      mr: '🪁 मकर संक्रांतीच्या हार्दिक शुभेच्छा! तिळगुळ घ्या, गोड गोड बोला. 🌼 आज एखादा छान उखाणा होऊन जाऊ दे!',
      hi: '🪁 मकर संक्रांति की हार्दिक शुभकामनाएँ! तिल-गुड़ खाइए, मीठा-मीठा बोलिए। 🌼 आज कोई प्यारा सा उखाणा हो जाए!',
      en: '🪁 Happy Makar Sankranti! Have some til-gul and speak sweetly. 🌼 How about a lovely ukhana today?',
    },
    activities: [a('ukhane', '💍 उखाणा घ्या', '💍 उखाणा कहें', '💍 Say an ukhana'), WISH],
  },
  {
    id: 'gudi-padwa',
    dates: ['2027-04-07', '2028-03-27'],
    greeting: {
      mr: '🚩 गुढीपाडव्याच्या आणि नववर्षाच्या हार्दिक शुभेच्छा! गुढी उभारली का? आज घरी पुरणपोळी? त्याची रेसिपी कुटुंबासाठी सांगाल का?',
      hi: '🚩 गुढी पाडवा और नववर्ष की हार्दिक शुभकामनाएँ! गुढी लगाई? आज घर में पूरनपोली? उसकी रेसिपी परिवार के लिए बताएँगे?',
      en: '🚩 Happy Gudi Padwa and a happy new year! Is your gudi up? Puranpoli at home today? Will you tell the family your recipe?',
    },
    activities: [a('recipe', '🍲 रेसिपी सांगा', '🍲 रेसिपी बताएँ', '🍲 Share a recipe'), WISH],
  },
  {
    id: 'ashadhi-ekadashi',
    dates: ['2027-07-14', '2028-07-03'],
    greeting: {
      mr: '🙏 आषाढी एकादशीच्या शुभेच्छा! आज वारी पंढरपुरात पोहोचली. विठ्ठल विठ्ठल! आवडता अभंग गाऊन पाठवाल का?',
      hi: '🙏 आषाढ़ी एकादशी की शुभकामनाएँ! आज वारी पंढरपुर पहुँच गई। विट्ठल विट्ठल! अपना पसंदीदा अभंग गाकर भेजेंगे?',
      en: '🙏 Happy Ashadhi Ekadashi! Today the Wari reaches Pandharpur. Vitthal Vitthal! Will you sing your favourite Abhang?',
    },
    activities: [
      a('abhang', '🙏 अभंग गा', '🙏 अभंग गाएँ', '🙏 Sing an Abhang'),
      a('wari', '🚩 आपली वारी', '🚩 हमारी वारी', '🚩 Our Wari'),
    ],
  },
  {
    id: 'ganeshotsav',
    dates: ['2027-09-04', '2028-08-23'],
    greeting: {
      mr: '🌺 गणपती बाप्पा मोरया! गणेशोत्सवाच्या हार्दिक शुभेच्छा. आज मोदकांची तयारी? तुमची आरती किंवा मोदकाची रेसिपी कुटुंबासाठी पाठवा!',
      hi: '🌺 गणपति बप्पा मोरया! गणेशोत्सव की हार्दिक शुभकामनाएँ। आज मोदक बन रहे हैं? अपनी आरती या मोदक की रेसिपी परिवार को भेजें!',
      en: '🌺 Ganpati Bappa Morya! Happy Ganeshotsav. Making modak today? Send the family your aarti or your modak recipe!',
    },
    activities: [
      a('abhang', '🎶 आरती गा', '🎶 आरती गाएँ', '🎶 Sing an aarti'),
      a('recipe', '🍲 मोदक रेसिपी', '🍲 मोदक रेसिपी', '🍲 Modak recipe'),
    ],
  },
  {
    id: 'diwali',
    dates: ['2027-10-29', '2028-10-17'],
    greeting: {
      mr: '🪔 दीपावलीच्या आणि लक्ष्मीपूजनाच्या हार्दिक शुभेच्छा! फराळ झाला का? चकली, करंजी, लाडू... तुमची खास फराळाची रेसिपी नातवंडांसाठी सांगा!',
      hi: '🪔 दीपावली और लक्ष्मी पूजन की हार्दिक शुभकामनाएँ! मिठाई-नमकीन बन गए? अपनी ख़ास रेसिपी पोते-पोतियों के लिए बताइए!',
      en: '🪔 Happy Diwali and Lakshmi Puja! Is the faral ready? Chakli, karanji, ladoo... share your special recipe with the grandchildren!',
    },
    activities: [a('recipe', '🍲 फराळ रेसिपी', '🍲 रेसिपी बताएँ', '🍲 Faral recipe'), WISH],
  },
];

/** The festival on this IST day, if any. */
export const festivalOn = (dayKey: string): Festival | undefined =>
  FESTIVALS.find((f) => f.dates.includes(dayKey));
