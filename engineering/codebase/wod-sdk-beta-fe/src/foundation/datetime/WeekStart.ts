// The weekday a calendar week starts on in a locale, and a day's column in such a week.

import { DaysPerWeek } from './TimeUnits';
import { Weekday } from './Weekday';

/** @internal The week data of `Intl.Locale`: a method in newer engines, a getter in older ones, absent in some. */
interface WeekDataLocale extends Intl.Locale {
  getWeekInfo?(): { readonly firstDay?: number };
  readonly weekInfo?: { readonly firstDay?: number };
}

/** @internal The regions whose week starts on Sunday, as CLDR 47 lists them. */
const SundayRegions =
  'AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE ' +
  'PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW';

/** @internal The regions whose week starts on Saturday. */
const SaturdayRegions = 'AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY';

/** @internal The region whose week starts on Friday. */
const FridayRegions = 'MV';

/** @internal Lists regions with the day their week starts on. */
function startingOn(day: Weekday, regions: string): ReadonlyArray<readonly [string, Weekday]> {
  return regions.split(' ').map((region) => [region, day] as const);
}

/** @internal The first weekday of each region that does not start on Monday. */
const RegionWeekStarts: ReadonlyMap<string, Weekday> = new Map([
  ...startingOn(Weekday.Sunday, SundayRegions),
  ...startingOn(Weekday.Saturday, SaturdayRegions),
  ...startingOn(Weekday.Friday, FridayRegions),
]);

/** Returns the weekday a week starts on in `locale`: Sunday for `en`, Monday for `ru`, `uz` and `en-GB`. */
export function weekStartOf(locale: string): Weekday {
  const tag = new Intl.Locale(locale) as WeekDataLocale;
  const firstDay = (tag.getWeekInfo?.() ?? tag.weekInfo)?.firstDay;
  // `firstDay` counts as ISO 8601 does, Sunday 7; `Weekday` counts Sunday 0.
  if (firstDay !== undefined) return (firstDay % DaysPerWeek) as Weekday;
  const region = tag.region ?? tag.maximize().region ?? '';
  return RegionWeekStarts.get(region) ?? Weekday.Monday;
}

/** Returns the column, 0 to 6, of an ISO weekday (Monday 1) in a week that starts on `weekStartsOn`. */
export function weekColumnOf(isoDay: number, weekStartsOn: Weekday): number {
  return (isoDay - weekStartsOn + DaysPerWeek) % DaysPerWeek;
}
