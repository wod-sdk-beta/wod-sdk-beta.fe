import { expect, it } from 'vitest';
import { isThenable } from '@src/foundation/async';

it('accepts a promise and any object or function with a then method', () => {
  const callable = Object.assign(() => undefined, { then: () => undefined });
  expect([Promise.resolve(), { then: () => undefined }, callable].every(isThenable)).toBe(true);
});

it('rejects everything that cannot be awaited', () => {
  expect([null, undefined, 0, 'then', true, {}, () => undefined, { then: true }].some(isThenable)).toBe(false);
});
