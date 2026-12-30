import type { Temporal } from 'temporal-polyfill';

/** Defines a raw RFC 9562 GUID string, the wire form of a .NET `System.Guid`. */
export type Guid = string & { readonly __brand: 'Guid' };

/** The hyphenated `D` form. */
const HyphenD = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Every byte as two hex digits. */
const HexByte = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));

/** Formats 16 bytes as a lower case hyphenated string. */
function format(b: Uint8Array): string {
  const h = (i: number): string => HexByte[b[i]!]!;
  return `${h(0)}${h(1)}${h(2)}${h(3)}-${h(4)}${h(5)}-${h(6)}${h(7)}-${h(8)}${h(9)}-${h(10)}${h(11)}${h(12)}${h(13)}${h(14)}${h(15)}`;
}

/**
 * Creates a UUIDv7, as .NET's `Guid.CreateVersion7()`; not monotonic within a millisecond.
 *
 * @param timestamp Epoch ms or an instant, now by default.
 */
function createV7(timestamp?: number | Temporal.Instant): Guid {
  const ms =
    timestamp === undefined ? Date.now() : typeof timestamp === 'number' ? timestamp : timestamp.epochMilliseconds;

  if (!Number.isSafeInteger(ms) || ms < 0 || ms >= 2 ** 48) {
    throw new RangeError('Guid.createV7: timestamp must fit the unsigned 48-bit millisecond wire field.');
  }
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);

  b[0] = (ms / 2 ** 40) & 0xff; // 48-bit big-endian unix_ts_ms
  b[1] = (ms / 2 ** 32) & 0xff;
  b[2] = (ms / 2 ** 24) & 0xff;
  b[3] = (ms / 2 ** 16) & 0xff;
  b[4] = (ms / 2 ** 8) & 0xff;
  b[5] = ms & 0xff;
  b[6] = (b[6]! & 0x0f) | 0x70; // version 7
  b[8] = (b[8]! & 0x3f) | 0x80; // variant 0b10

  return format(b) as Guid;
}

/** Creates a random UUIDv4, as .NET's `Guid.NewGuid()`. */
function createV4(): Guid {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  b[6] = (b[6]! & 0x0f) | 0x40; // version 4
  b[8] = (b[8]! & 0x3f) | 0x80; // variant 0b10
  return format(b) as Guid;
}

/** The nil GUID, as .NET's `Guid.Empty`. */
const empty = '00000000-0000-0000-0000-000000000000' as Guid;

/** Checks for a hyphenated GUID of any version. */
function isGuid(s: string): s is Guid {
  return typeof s === 'string' && HyphenD.exec(s)?.[0] === s;
}

/** Returns the lower-cased GUID; throws a `TypeError` on any other string. */
function parse(s: string): Guid {
  if (!(typeof s === 'string' && HyphenD.exec(s)?.[0] === s)) throw new TypeError(`Invalid GUID: "${s}"`);
  return s.toLowerCase() as Guid;
}

/** Returns the lower-cased GUID, or `undefined` for any other string. */
function tryParse(s: string): Guid | undefined {
  return typeof s === 'string' && HyphenD.exec(s)?.[0] === s ? (s.toLowerCase() as Guid) : undefined;
}

/** Checks two GUIDs for equality, in any case. */
function equals(a: Guid, b: Guid): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

/** Orders two GUIDs as lower case text: v7 values by creation time. */
function compare(a: Guid, b: Guid): number {
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  return x < y ? -1 : x > y ? 1 : 0;
}

/** Returns the version digit, or `undefined` for a non-GUID. */
function version(s: string): number | undefined {
  return typeof s === 'string' && HyphenD.exec(s)?.[0] === s ? parseInt(s[14]!, 16) : undefined;
}

/** Returns the GUID itself, as .NET\'s `ToString("D")`. */
function toString(g: Guid): string {
  return g;
}

/** Factories and helpers of {@link Guid}, named after .NET's `System.Guid` statics. */
export const Guid = {
  createV7,
  createV4,
  empty,
  parse,
  tryParse,
  isGuid,
  equals,
  compare,
  version,
  toString,
} as const;
