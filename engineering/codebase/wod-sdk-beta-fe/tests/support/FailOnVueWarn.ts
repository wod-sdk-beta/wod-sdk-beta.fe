import { afterEach, expect } from 'vitest';

/*
 * Setup file that turns a Vue warning into a failure of the test that raised it. Register it before any other setup
 * file: after-hooks run last-registered first, so its check then sees the warnings of the unmount too. A test that
 * silences `console.warn` with a spy opts out of the check for as long as the spy stands.
 */

/** What Vue's runtime and reactivity warnings both start with. */
const VueWarnPrefix = '[Vue warn]';

/** Holds the console's own `warn`, which outlives the file: each file wraps it again, never a wrapper of a wrapper. */
const NativeWarnKey = Symbol.for('wod.tests.nativeWarn');

const store = globalThis as unknown as Record<symbol, typeof console.warn | undefined>;
const nativeWarn = (store[NativeWarnKey] ??= console.warn.bind(console));

let warnings: Array<string> = [];
let expected: Array<RegExp> = [];

console.warn = (...args: Array<unknown>): void => {
  // Vue passes the message and the component trace as strings, among live objects that may refuse `String()`.
  const message = args.filter((argument) => typeof argument === 'string').join(' ');
  if (message.startsWith(VueWarnPrefix)) warnings.push(message);
  nativeWarn(...args);
};

/** Declares that the running test raises a Vue warning matching `pattern`; the test fails when none does. */
export function expectVueWarn(pattern: RegExp): void {
  expected.push(pattern);
}

afterEach(() => {
  const unexpected = warnings.filter((warning) => !expected.some((pattern) => pattern.test(warning)));
  const missing = expected.filter((pattern) => !warnings.some((warning) => pattern.test(warning)));
  warnings = [];
  expected = [];
  expect(unexpected, 'unexpected Vue warnings').toEqual([]);
  expect(missing, 'expected Vue warnings that never came').toEqual([]);
});
