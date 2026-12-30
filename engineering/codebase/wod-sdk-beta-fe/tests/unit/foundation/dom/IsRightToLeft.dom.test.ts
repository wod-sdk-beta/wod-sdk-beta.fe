import { expect, it } from 'vitest';
import { isRightToLeft } from '@src/foundation/dom';

it('reads the computed direction, inherited from an ancestor', () => {
  document.body.innerHTML = '<div style="direction: rtl"><span></span></div><p></p>';
  expect(isRightToLeft(document.querySelector('span'))).toBe(true);
  expect(isRightToLeft(document.querySelector('p'))).toBe(false);
});

it('is false without an element, and for a document without a window', () => {
  expect(isRightToLeft(null)).toBe(false);
  expect(isRightToLeft(undefined)).toBe(false);
  expect(isRightToLeft(document.implementation.createHTMLDocument().body)).toBe(false);
});
