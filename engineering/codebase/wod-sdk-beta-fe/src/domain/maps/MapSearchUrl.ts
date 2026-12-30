import { MapProvider } from './MapProvider';

/** Defines what names a place to a map. */
export interface MapSearchTarget {
  /** The place's name or address, which the map searches. */
  readonly query?: string | null;

  /** The latitude, -90 to 90; counts only with a valid `lng`. */
  readonly lat?: number | null;

  /** The longitude, -180 to 180; counts only with a valid `lat`. */
  readonly lng?: number | null;

  /** The BCP 47 tag of the map's interface language, which only Google honors. */
  readonly locale?: string | null;
}

/** The longest place text a link carries, far under Google's URL limit. */
export const MapQueryMaxLength = 256;

/** The street-level zoom of a Yandex coordinate pin, on its scale of 1 to 19. */
const YandexPinZoom = 16;

/** The search addresses of each map. */
const YandexMapsUrl = 'https://yandex.com/maps/';
const GoogleSearchUrl = 'https://www.google.com/maps/search/?api=1';

/** A lone UTF-16 surrogate, which `encodeURIComponent` refuses. */
const LoneSurrogate = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

/** A language and an optional region, as `uz`, `pt-BR` or `es-419`; a script tag is dropped. */
const LocaleTag = /^([A-Za-z]{2,3})(?:-[A-Za-z]{4})?(?:-([A-Za-z]{2}|\d{3}))?(?:-|$)/;

/** Collapses whitespace and caps the length; `undefined` for a blank text. */
function normalizeQuery(query: string | null | undefined): string | undefined {
  if (typeof query !== 'string') return undefined;
  const text = query.replace(/\s+/g, ' ').trim().slice(0, MapQueryMaxLength).trim().replace(LoneSurrogate, '�');
  return text === '' ? undefined : text;
}

/** Checks for a finite number within `limit` of zero. */
function isInRange(value: number | null | undefined, limit: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit;
}

/** Returns both coordinates rounded to six decimals, so no URL carries an exponent. */
function normalizeCoordinates(
  lat: number | null | undefined,
  lng: number | null | undefined,
): { readonly lat: string; readonly lng: string } | undefined {
  if (!isInRange(lat, 90) || !isInRange(lng, 180)) return undefined;
  const format = (value: number): string => String(Number(value.toFixed(6)));
  return { lat: format(lat), lng: format(lng) };
}

/** Returns the tag's language and region, or `undefined` for no BCP 47 tag. */
function normalizeLocale(locale: string | null | undefined): string | undefined {
  const match = typeof locale === 'string' ? LocaleTag.exec(locale.trim()) : null;
  if (!match) return undefined;
  const language = match[1]!.toLowerCase();
  const region = match[2];
  return region ? `${language}-${region.toUpperCase()}` : language;
}

/**
 * Builds the `https` URL that opens a place in a map, or `undefined` when the target names none.
 *
 * @remarks Yandex takes longitude first; in Google the text wins over coordinates. See MapLinks.spec.md.
 */
export function mapSearchUrl(provider: MapProvider, target: MapSearchTarget): string | undefined {
  const query = normalizeQuery(target.query);
  const coordinates = normalizeCoordinates(target.lat, target.lng);
  if (query === undefined && coordinates === undefined) return undefined;

  if (provider === MapProvider.Yandex) {
    const parts: Array<string> = [];
    if (query !== undefined) parts.push(`text=${encodeURIComponent(query)}`);
    if (coordinates !== undefined) parts.push(`pt=${coordinates.lng},${coordinates.lat}`, `z=${YandexPinZoom}`);
    return `${YandexMapsUrl}?${parts.join('&')}`;
  }

  if (provider === MapProvider.Google) {
    const place = query ?? `${coordinates!.lat},${coordinates!.lng}`;
    const locale = normalizeLocale(target.locale);
    return `${GoogleSearchUrl}&query=${encodeURIComponent(place)}${locale ? `&hl=${locale}` : ''}`;
  }

  return undefined;
}
