// One dictionary per locale for the whole app:
// - the website's strings, copied verbatim into ./web (keep them in sync);
// - check-in strings from ./checkin under a `ci.` prefix;
// - mobile-only strings from ./areas.
// Kazakh and Russian are primary, English is additional (SRS §7).
import { appStrings } from './areas/app';
import { attendeeStrings } from './areas/attendee';
import { organizerStrings } from './areas/organizer';
import { workspaceStrings } from './areas/workspace';
import { checkin, type CheckinKey } from './checkin';
import { dictionaries as web, type Locale } from './web/dictionaries';

export { LOCALES, type Locale } from './web/dictionaries';

type CheckinDictionary = { [K in CheckinKey as `ci.${K}`]: string };

function prefixed(d: Record<CheckinKey, string>): CheckinDictionary {
  return Object.fromEntries(Object.entries(d).map(([k, v]) => [`ci.${k}`, v])) as CheckinDictionary;
}

function build(l: Locale) {
  return {
    ...web[l],
    ...prefixed(checkin[l]),
    ...appStrings[l],
    ...attendeeStrings[l],
    ...organizerStrings[l],
    ...workspaceStrings[l],
  };
}

const ru = build('ru');
export type MessageKey = keyof typeof ru;

export const dictionaries: Record<Locale, Record<MessageKey, string>> = { ru, kk: build('kk'), en: build('en') };
