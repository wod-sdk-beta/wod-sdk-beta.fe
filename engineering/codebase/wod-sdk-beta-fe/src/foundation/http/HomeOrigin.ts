// The one origin rule for credentials: bearer, antiforgery header and cookies go to the home origin only.

/** Stands in for an unknown home origin, so only a relative URL resolves onto it. */
const RelativeBase = 'http://relative.invalid';
/**
 * @internal Checks whether a URL stays on the home origin: the `baseUrl`'s, else the page's.
 *
 * @param url A relative URL does; an absolute one only when the URL parser reads the same origin.
 * @param baseUrl The client's base.
 */
export function isHomeOrigin(url: string, baseUrl: string): boolean {
  let home: string | undefined;
  try {
    home = new URL(baseUrl).origin;
  } catch {
    home = typeof location === 'undefined' ? undefined : location.origin;
  }
  if (!home || home === 'null') home = RelativeBase;
  try {
    return new URL(url, home).origin === home;
  } catch {
    return false;
  }
}
