// The one origin rule for credentials: the bearer, the antiforgery header and cookies go only to the home origin.
// Internal: shared by `createApiClient` and `xhrUploadTransport`, and absent from `index.ts` on purpose (a caller
// has no use for it; each owner exposes the rule through its own `baseUrl` option).

/** Stands in for the home origin when none is known, so only a relative URL resolves back onto it. */
const RelativeBase = 'http://relative.invalid';
/**
 * Whether a request URL stays on the home origin: the absolute `baseUrl`'s, else the page's, else none known. A
 * relative URL does; an absolute, protocol-relative or backslash-separated one does only when its origin matches, as
 * the URL parser reads it, and never when no home origin is known.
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
