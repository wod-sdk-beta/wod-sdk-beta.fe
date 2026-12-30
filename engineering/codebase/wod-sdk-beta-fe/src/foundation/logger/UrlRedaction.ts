// Edits the text, not a parsed `URL`, so a relative URL works and the kept parts are not re-encoded.

import { DefaultRedactionMask } from './Redaction';
import { matchesName, SensitiveNameFragments } from './SensitiveNames';

/** The parameters masked by default: the credential fragments and names matched whole. */
export const DefaultRedactUrlParams: ReadonlyArray<string> = Object.freeze([
  ...SensitiveNameFragments,
  'code',
  'state',
  'key',
  'sig',
  'auth',
  'jwt',
]);

/** Decodes a key for comparison, keeping the raw text of a malformed escape. */
function decodeKey(raw: string): string {
  try {
    return decodeURIComponent(raw.replace(/\+/gu, ' '));
  } catch {
    return raw;
  }
}

/** Masks every matching `name=value` pair of an `a=1&b=2` string. */
function redactParams(raw: string, names: ReadonlyArray<string>, mask: string): string {
  return raw
    .split('&')
    .map((pair) => {
      const separator = pair.indexOf('=');
      const key = separator === -1 ? pair : pair.slice(0, separator);
      return separator !== -1 && matchesName(decodeKey(key), names) ? `${key}=${mask}` : pair;
    })
    .join('&');
}

/** Scrubs a fragment: a hash route's query, or a fragment that is itself a parameter list. */
function redactFragment(fragment: string, names: ReadonlyArray<string>, mask: string): string {
  const query = fragment.indexOf('?');
  if (query !== -1) return `${fragment.slice(0, query + 1)}${redactParams(fragment.slice(query + 1), names, mask)}`;
  return fragment.includes('=') ? redactParams(fragment, names, mask) : fragment;
}

/** Drops `user:pass@` from an absolute or protocol-relative URL. */
function stripUserInfo(url: string): string {
  const authority = /^((?:[a-z][a-z\d+.-]*:)?\/\/)([^/?#]*)/iu.exec(url);
  if (!authority) return url;
  const [whole, prefix = '', host = ''] = authority;
  const at = host.lastIndexOf('@');
  return at === -1 ? url : `${prefix}${host.slice(at + 1)}${url.slice(whole.length)}`;
}

/**
 * Copies a URL without credentials: user info dropped, matching query and fragment parameters masked.
 *
 * @remarks Never throws; on a failure the query and the fragment are dropped.
 */
export function redactUrl(
  url: string,
  params: ReadonlyArray<string> = DefaultRedactUrlParams,
  mask: string = DefaultRedactionMask,
): string {
  try {
    const names = params;
    const bare = stripUserInfo(url);
    const hash = bare.indexOf('#');
    const beforeHash = hash === -1 ? bare : bare.slice(0, hash);
    const fragment = hash === -1 ? undefined : bare.slice(hash + 1);
    const query = beforeHash.indexOf('?');
    const path = query === -1 ? beforeHash : beforeHash.slice(0, query);
    const search = query === -1 ? '' : `?${redactParams(beforeHash.slice(query + 1), names, mask)}`;
    return `${path}${search}${fragment === undefined ? '' : `#${redactFragment(fragment, names, mask)}`}`;
  } catch {
    return url.split(/[?#]/u)[0] ?? '';
  }
}
