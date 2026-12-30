import { ExtensionTokenPolicy } from './ExtensionTokenPolicy';

/** Defines the part of a `File` that `accept` matching reads. */
export interface FileLike {
  /** The file name with its extension. */
  readonly name: string;

  /** The MIME type, empty for a type the browser does not know. */
  readonly type: string;
}

/** Splits an `accept` string into lower-cased tokens; `[]` for an absent or blank one. */
export function parseAcceptTokens(accept?: string): Array<string> {
  if (accept === undefined || accept === '') return [];
  return accept
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter((token) => token.length > 0);
}

/** The verdict on an extension token without a file name. */
const Unverifiable = 'unverifiable';

/** Tests one lower-cased token against a name and a type. */
function tokenMatches(token: string, name: string, type: string): boolean | typeof Unverifiable {
  if (token.startsWith('.')) {
    if (name === '') return Unverifiable;
    return name.endsWith(token);
  }
  if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1));
  return type === token;
}

/**
 * Checks a file against an `accept` list, in any case; a list with no token accepts everything.
 *
 * @param accept Extensions (`.png`), wildcard types (`image/*`) and exact MIME types, comma-separated.
 */
export function matchesAccept(file: FileLike, accept?: string): boolean {
  const tokens = parseAcceptTokens(accept);
  if (tokens.length === 0) return true;

  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return tokens.some((token) => tokenMatches(token, name, type) === true);
}

/** Defines the type-only `accept` check. */
export interface MatchesAcceptTypeOptions {
  /** How an extension token reads without a file name; `allow` by default. */
  readonly extensionTokens?: ExtensionTokenPolicy;
}

/**
 * Checks a MIME type alone, as `dragenter` exposes it; re-check the dropped `File` with `matchesAccept`.
 *
 * @param mimeType The type of a `DataTransferItem`.
 */
export function matchesAcceptType(mimeType: string, accept?: string, options?: MatchesAcceptTypeOptions): boolean {
  const tokens = parseAcceptTokens(accept);
  if (tokens.length === 0) return true;

  const allowUnverifiable = (options?.extensionTokens ?? ExtensionTokenPolicy.Allow) === ExtensionTokenPolicy.Allow;
  const type = mimeType.toLowerCase();

  return tokens.some((token) => {
    const verdict = tokenMatches(token, '', type);
    return verdict === Unverifiable ? allowUnverifiable : verdict;
  });
}
