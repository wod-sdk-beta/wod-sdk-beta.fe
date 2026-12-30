import { describe, expect, it } from 'vitest';
import { createLocaleFormatters, formatMoney, formatNumber } from '@src/foundation/i18n';

const english = createLocaleFormatters('en-US');

describe('a negative number that rounds to zero', () => {
  it.each([
    ['number', () => english.number(-0.0001)],
    ['number of -0', () => english.number(-0)],
    ['formatNumber', () => formatNumber(-0.04, 'uz', { maximumFractionDigits: 1 })],
  ])('loses its sign in %s', (_name, write) => {
    expect(write()).toBe('0');
  });

  it('loses its sign in a sum and a percentage', () => {
    expect(english.currency(-0.001, 'USD')).toBe('$0.00');
    expect(english.percent(-0.001)).toBe('0%');
    expect(formatMoney(-0.4, 'USD', 'en-US')).toBe('$0');
    expect(formatMoney(-0.4, 'USD', 'ru')).toBe('0\u00a0$');
  });

  it('keeps the sign the caller asks for', () => {
    expect(english.number(-0.0001, { signDisplay: 'always' })).toBe('+0');
  });
});

it('keeps the sign of a negative number that shows a digit', () => {
  expect(english.number(-0.5)).toBe('-0.5');
  expect(english.currency(-0.01, 'USD')).toBe('-$0.01');
});
