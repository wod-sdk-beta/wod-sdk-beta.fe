/** The schemes a link may have. */
const NavigationProtocols = new Set(['http:', 'https:', 'mailto:', 'tel:']);

/** The schemes an image or a media source may have. */
const ResourceProtocols = new Set(['http:', 'https:', 'blob:']);

/** Stands in for the page, so a relative URL parses. */
const ParserBase = 'https://url-validation.invalid/';
/** A stated absolute web address, `https://host`. */
const WebAddressRegex = /^https?:\/\//i;

/** The HTML references that could spell a scheme, as an attribute reads them: `&tab=1` is a parameter. */
const ReferenceRegex = /&(?:(#x[\da-f]+|#\d+);?|(colon|tab|newline|amp);|(amp)(?![\da-z=]))/gi;

/** Decodes the HTML references that could spell a scheme. */
function decodeReferences(value: string): string {
  return value.replace(ReferenceRegex, (match, numeric?: string, named?: string, bare?: string) => {
    const name = (numeric ?? named ?? bare ?? '').toLowerCase();
    if (name === 'colon') return ':';
    if (name === 'tab') return '\t';
    if (name === 'newline') return '\n';
    if (name === 'amp') return '&';
    const point = name.startsWith('#x') ? Number.parseInt(name.slice(2), 16) : Number.parseInt(name.slice(1), 10);
    return Number.isFinite(point) && point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : match;
  });
}

/** Returns the URL when its parsed scheme is allowed, else `undefined`. */
function selectSafeUrl(value: unknown, protocols: ReadonlySet<string>): string | undefined {
  if (typeof value !== 'string') return undefined;
  if ([...value].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) return undefined;
  let candidate = value.trim();
  // A pipeline may have decoded once already: decode a few layers and refuse what is still encoded.
  for (let pass = 0; pass < 4; pass += 1) {
    const decoded = decodeReferences(candidate);
    if (decoded === candidate) break;
    candidate = decoded;
  }
  if (candidate.search(ReferenceRegex) !== -1) return undefined;
  if ([...candidate].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) {
    return undefined;
  }
  try {
    const parsed = new URL(candidate, ParserBase);
    return protocols.has(parsed.protocol) ? candidate : undefined;
  } catch {
    return undefined;
  }
}

/** Extends a URL with the schemes each DOM boundary allows. */
export const UrlExtensions = {
  /** Returns a link destination of an allowed scheme, its HTML references decoded. */
  safeNavigation(value: unknown): string | undefined {
    return selectSafeUrl(value, NavigationProtocols);
  },
  /** Returns a resource address of an allowed scheme, its HTML references decoded. */
  safeResource(value: unknown): string | undefined {
    return selectSafeUrl(value, ResourceProtocols);
  },
  /** Returns an absolute web address from outside, normalized, with a host and no credentials. */
  safeWeb(value: unknown): string | undefined {
    if (typeof value !== 'string') return undefined;
    const text = value.trim();
    if (!WebAddressRegex.test(text)) return undefined;
    try {
      const url = new URL(text);
      return url.hostname && !url.username && !url.password ? url.href : undefined;
    } catch {
      return undefined;
    }
  },
} as const;
