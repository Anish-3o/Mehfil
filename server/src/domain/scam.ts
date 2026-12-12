// Quick signs that a forwarded message may be a scam: a link, or words about OTPs, money,
// prizes, banks, police or hurry. Used to decide which forwarded messages to check, and as
// the answer when the AI is not set up. Pure logic.

const LINK =
  /(https?:\/\/|www\.|bit\.ly|tinyurl|\b[a-z0-9-]+\.(com|in|net|org|info|xyz|top|link|live|site|online|co)\b)/i;

const SIGNS: Record<string, string[]> = {
  otp: ['otp', 'ओटीपी', 'upi pin', 'pin number', 'पिन', 'password', 'पासवर्ड', 'cvv'],
  bank: [
    'kyc',
    'केवायसी',
    'bank account',
    'बँक',
    'बैंक',
    'account blocked',
    'pan card',
    'aadhaar',
    'आधार',
    'upi',
  ],
  money: [
    'refund',
    'रिफंड',
    'cashback',
    'कॅशबॅक',
    '₹',
    'rs.',
    'paise',
    'पैसे',
    'पैसा',
    'rupees',
    'रुपये',
    'loan',
    'लोन',
    'कर्ज',
  ],
  prize: [
    'lottery',
    'लॉटरी',
    'लाटरी',
    'prize',
    'बक्षीस',
    'इनाम',
    'winner',
    'जिंकलात',
    'जीत',
    'kbc',
    'gift',
    'गिफ्ट',
    'free',
    'फ्री',
    'मोफत',
  ],
  threat: [
    'police',
    'पोलीस',
    'पुलिस',
    'cbi',
    'arrest',
    'अटक',
    'गिरफ्तार',
    'customs',
    'कस्टम',
    'parcel',
    'पार्सल',
    'court',
    'electricity',
    'वीज',
    'बिजली',
    'disconnect',
  ],
  hurry: [
    'urgent',
    'तात्काळ',
    'ताबडतोब',
    'तुरंत',
    'immediately',
    'today only',
    'last date',
    'within 24',
  ],
};

/** The kinds of warning signs found (empty if none): 'link', 'otp', 'bank', 'money', … */
export function scamSigns(text: string): string[] {
  const lower = text.toLowerCase();
  const found = Object.entries(SIGNS)
    .filter(([, words]) => words.some((w) => lower.includes(w)))
    .map(([kind]) => kind);
  return LINK.test(text) ? ['link', ...found] : found;
}

/** Worth checking: a link, or a sign of money or a threat. A forwarded "good morning" is not. */
export const looksRisky = (text: string): boolean => scamSigns(text).length > 0;
