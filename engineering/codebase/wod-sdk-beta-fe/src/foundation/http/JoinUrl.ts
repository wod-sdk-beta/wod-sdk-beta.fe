/** The slashes a base ends with. */
const TrailingSlashesRegex = /\/+$/;

/** @internal Joins a base URL and a path without doubling a slash; a path without one keeps the base's own. */
export function joinUrl(baseUrl: string, path: string): string {
  const base = baseUrl.replace(TrailingSlashesRegex, '');
  return `${base}${path.startsWith('/') || base === baseUrl ? '' : '/'}${path}`;
}
