import { describe, expect, it } from 'vitest';
import { JsonNumberExtensions } from '@src/presentation/forms/jsonEditor/JsonNumberExtensions';

describe('JsonNumberExtensions', () => {
  it.each([
    ...['0', '-0', '0.10', '1e23', '1.2E+2', '5e-324', '9007199254740992'],
    // As JavaScript, and as a writer of 17 digits, spells a double.
    ...['12345678901234567000', '0.30000000000000004', '0.10000000000000001'],
  ])('keeps %s', (text) => {
    expect(JsonNumberExtensions.isExact(text)).toBe(true);
  });

  it.each(['9007199254740993', '12345678901234567890', '3.14159265358979323846', '1e400', '1e-400', '0x10', ''])(
    'does not keep %j',
    (text) => {
      expect(JsonNumberExtensions.isExact(text)).toBe(false);
    },
  );

  it('finds a number past the precision, but not one inside a string', () => {
    const long = '12345678901234567890';
    expect(JsonNumberExtensions.findInexact(`{"${long}": 1, "a\\"b": [-2.5e3, ${long}]}`)).toBe(long);
    expect(JsonNumberExtensions.findInexact(`{"id": "${long}", "n": 7}`)).toBeUndefined();
  });
});
