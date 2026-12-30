/** @internal Returns `navigator.geolocation` where it is callable; never throws. */
export function geolocationApi(): Geolocation | undefined {
  try {
    if (typeof navigator === 'undefined') return undefined;

    const geolocation: unknown = navigator.geolocation;
    if (typeof geolocation !== 'object' || geolocation === null) return undefined;
    if (typeof (geolocation as Geolocation).getCurrentPosition !== 'function') return undefined;

    return geolocation as Geolocation;
  } catch {
    return undefined;
  }
}

/**
 * Checks whether the Geolocation API exists; false under SSR.
 *
 * @remarks Present is not allowed: a request can still answer `denied` or `unavailable`.
 */
export function canLocate(): boolean {
  return geolocationApi() !== undefined;
}
