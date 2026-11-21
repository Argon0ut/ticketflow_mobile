// Mobile-only strings for the app shell (tabs, More, sign-in prompt).
// `ru` defines the key set; kk and en must match it.
const ru = {
  'tab.checkin': 'Контроль',
  'tab.more': 'Ещё',
  'more.account': 'Аккаунт',
  'more.language': 'Язык',
  'more.app': 'Приложение',
  'auth.requiredTitle': 'Нужен вход',
  'auth.requiredBody': 'Войдите или зарегистрируйтесь, чтобы открыть этот раздел.',
  'error.backend_required': 'Этот раздел работает только с сервером BiletFlow (EXPO_PUBLIC_API_URL).',
  'error.timeout': 'Сервер слишком долго не отвечает.',
  'error.forbidden_role': 'Недостаточно прав для этого раздела.',
  'error.not_checked_in': 'Билет не отмечен на входе.',
  'common.share': 'Поделиться',
  'common.close': 'Закрыть',
  'common.pick': 'Выбрать',
};

type Keys = Record<keyof typeof ru, string>;

const kk: Keys = {
  'tab.checkin': 'Бақылау',
  'tab.more': 'Тағы',
  'more.account': 'Аккаунт',
  'more.language': 'Тіл',
  'more.app': 'Қосымша',
  'auth.requiredTitle': 'Кіру қажет',
  'auth.requiredBody': 'Бұл бөлімді ашу үшін кіріңіз немесе тіркеліңіз.',
  'error.backend_required': 'Бұл бөлім тек BiletFlow серверімен жұмыс істейді (EXPO_PUBLIC_API_URL).',
  'error.timeout': 'Сервер тым ұзақ жауап бермей тұр.',
  'error.forbidden_role': 'Бұл бөлімге құқық жеткіліксіз.',
  'error.not_checked_in': 'Билет кіреберісте белгіленбеген.',
  'common.share': 'Бөлісу',
  'common.close': 'Жабу',
  'common.pick': 'Таңдау',
};

const en: Keys = {
  'tab.checkin': 'Check-in',
  'tab.more': 'More',
  'more.account': 'Account',
  'more.language': 'Language',
  'more.app': 'App',
  'auth.requiredTitle': 'Sign in required',
  'auth.requiredBody': 'Sign in or create an account to open this section.',
  'error.backend_required': 'This section needs the BiletFlow server (EXPO_PUBLIC_API_URL).',
  'error.timeout': 'The server took too long to respond.',
  'error.forbidden_role': 'You do not have access to this section.',
  'error.not_checked_in': 'This ticket is not checked in.',
  'common.share': 'Share',
  'common.close': 'Close',
  'common.pick': 'Choose',
};

export const appStrings = { ru, kk, en };
