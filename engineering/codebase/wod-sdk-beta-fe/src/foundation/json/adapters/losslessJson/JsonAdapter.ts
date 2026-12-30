import { parse, stringify } from 'lossless-json';
import type { ExactNumber } from '../../../numbers';
import { isExactNumber } from '../../../numbers/ExactNumberRegistry';

/** @internal Parses text whose keys are already encoded, away from the vendor's special properties. */
export function parseJson(text: string, number: (token: string) => ExactNumber): unknown {
  return parse(text, undefined, { parseNumber: number });
}

/** @internal Writes exact numbers as tokens, ahead of their throwing `toJSON`. */
export function stringifyJson(value: unknown, space = 0): string {
  const text = stringify(value, undefined, space, [
    {
      test: isExactNumber,
      stringify: (number) => {
        if (!isExactNumber(number)) throw new Error('Exact number serialization invariant failed.');
        return number.toString();
      },
    },
  ]);
  if (text === undefined) throw new Error('JSON serialization invariant failed.');
  return text;
}
