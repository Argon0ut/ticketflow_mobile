// Mobile-only strings for the attendee screens (web strings come from ../web).
// `ru` defines the key set; kk and en must match it.
const ru = {
  // Email links may open outside the app: the code can be pasted by hand.
  'auth.token': 'Код из письма',
  'auth.tokenHint': 'Вставьте код из ссылки в письме (после token=).',
};

type Keys = Record<keyof typeof ru, string>;
const kk: Keys = {
  'auth.token': 'Хаттағы код',
  'auth.tokenHint': 'Хаттағы сілтемедегі кодты қойыңыз (token= кейінгі бөлігі).',
};
const en: Keys = {
  'auth.token': 'Code from the email',
  'auth.tokenHint': 'Paste the code from the link in the email (after token=).',
};

export const attendeeStrings = { ru, kk, en };
