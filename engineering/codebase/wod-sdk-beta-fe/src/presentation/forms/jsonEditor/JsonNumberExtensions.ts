/** The significant digits `Number.prototype.toPrecision` writes at most. */
const MaxPrecision = 100;

/** The digits and the exponent of a decimal number. */
const DecimalRegex = /^-?(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i;

/** The strings and the numbers of a JSON text: a number inside a string is part of the string. */
const StringOrNumberRegex = /"(?:\\.|[^"\\])*"|-?\d[\d.eE+-]*/g;

/** Writes a decimal the one way all its spellings share, `120` and `1.2e2` alike; `null` for no decimal. */
function normalize(text: string): string | null {
  const match = DecimalRegex.exec(text);
  if (!match) return null;
  const [, whole = '', fraction = '', exponent = '0'] = match;
  const digits = (whole + fraction).replace(/^0+/, '');
  const significant = digits.replace(/0+$/, '');
  if (significant === '') return '0';
  return `${significant}e${Number(exponent) - fraction.length + digits.length - significant.length}`;
}

/** Extends the text of a JSON number, which can have more digits than a JavaScript number keeps. */
export const JsonNumberExtensions = {
  /** Checks whether a JavaScript number keeps every digit a text writes. */
  isExact(text: string): boolean {
    const written = normalize(text);
    const value = Number(text);
    if (written === null || !Number.isFinite(value)) return false;
    if (written === normalize(String(value))) return true;
    // Another writer may spell a double with 17 digits, `0.10000000000000001`: as many digits of it must agree.
    const digits = written.indexOf('e');
    return digits > 0 && digits <= MaxPrecision && written === normalize(value.toPrecision(digits));
  },

  /** Returns the first number of a valid JSON text that would lose digits, or `undefined`. */
  findInexact(text: string): string | undefined {
    for (const [token] of text.matchAll(StringOrNumberRegex)) {
      if (!token.startsWith('"') && !JsonNumberExtensions.isExact(token)) return token;
    }
    return undefined;
  },
} as const;
