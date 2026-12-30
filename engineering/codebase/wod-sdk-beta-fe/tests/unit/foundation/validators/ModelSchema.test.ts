import { describe, expect, it } from 'vitest';
import { modelSchema, number, optionalMember, string } from '@src/foundation/validators';

interface Home {
  readonly name: string;
  readonly rooms?: number;
}

const home = modelSchema<Home>({ name: string(), rooms: optionalMember(number()) });

describe('modelSchema', () => {
  it('reads a declared model and drops what it does not declare', () => {
    expect(home.validate({ name: 'Flat', rooms: 2, secret: 1 })).toEqual({
      ok: true,
      value: { name: 'Flat', rooms: 2 },
    });
  });

  it('reads `null` and absence as a member left out', () => {
    for (const answer of [{ name: 'Flat', rooms: null }, { name: 'Flat' }]) {
      const read = home.validate(answer);
      expect(read.ok && read.value.rooms).toBeUndefined();
      expect(read.ok).toBe(true);
    }
  });

  it('still fails a member of the wrong type, at its own path', () => {
    const read = home.validate({ name: 'Flat', rooms: 'two' });
    expect(!read.ok && read.failure.issues.map((issue) => issue.path)).toEqual([['rooms']]);
  });

  it('cannot forget a member, the optional ones included', () => {
    // @ts-expect-error — `rooms` is missing from the shape.
    expect(() => modelSchema<Home>({ name: string() })).not.toThrow();
  });
});
