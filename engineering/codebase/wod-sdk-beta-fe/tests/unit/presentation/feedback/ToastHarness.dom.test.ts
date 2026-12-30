import { expect, it } from 'vitest';
import { fakeAnimations, resetToasts } from './ToastHarness';

it('leaves no `animate` of its own on `HTMLElement.prototype`, for the files that share the worker', () => {
  const hadOwn = Object.hasOwn(HTMLElement.prototype, 'animate');
  fakeAnimations();
  resetToasts();

  expect(Object.hasOwn(HTMLElement.prototype, 'animate')).toBe(hadOwn);
});
