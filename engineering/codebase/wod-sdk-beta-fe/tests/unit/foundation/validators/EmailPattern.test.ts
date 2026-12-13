import { describe, expect, it } from 'vitest';
import { email } from '@src/foundation/validators';

/*
 * FE1-19: the email rule refuses an empty domain label and an address over 254 characters, and a long input without
 * a match returns quickly (the old pattern backtracked quadratically). `unit` project (node).
 */

const accepts = (value: string): boolean => email().validate(value).ok;

describe('the email rule', () => {
  it('rejects a pathological 40k-character input in under 50 ms', () => {
    const input = 'a@' + 'a.'.repeat(20000) + ' ';
    const start = performance.now();
    const outcome = accepts(input);
    const elapsed = performance.now() - start;
    expect(outcome).toBe(false);
    expect(elapsed).toBeLessThan(50);
  });

  it('rejects a pathological 250-character input under the length cap in under 5 ms', () => {
    const input = 'a@' + 'a.'.repeat(124) + ' ';
    expect(input.length).toBeLessThanOrEqual(254);
    const start = performance.now();
    const outcome = accepts(input);
    const elapsed = performance.now() - start;
    expect(outcome).toBe(false);
    expect(elapsed).toBeLessThan(5);
  });

  it('accepts a@b.co and a.b@c.d.e', () => {
    expect(accepts('a@b.co')).toBe(true);
    expect(accepts('a.b@c.d.e')).toBe(true);
  });

  it('rejects a@.b, a@b., a@b..c and a 255-character address', () => {
    expect(accepts('a@.b')).toBe(false);
    expect(accepts('a@b.')).toBe(false);
    expect(accepts('a@b..c')).toBe(false);
    const long = `${'a'.repeat(255 - '@b.co'.length)}@b.co`;
    expect(long).toHaveLength(255);
    expect(accepts(long)).toBe(false);
    expect(accepts(long.slice(1))).toBe(true);
  });
});
