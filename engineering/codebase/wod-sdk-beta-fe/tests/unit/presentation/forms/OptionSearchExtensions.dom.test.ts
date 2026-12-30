import { describe, expect, it } from 'vitest';
import { OptionSearchExtensions } from '@src/presentation/forms/OptionSearchExtensions';

describe('OptionSearchExtensions.matches', () => {
  it.each([
    ['a part of the text', 'United States', 'state', 'en', true],
    ['any case', 'France', 'FRA', 'en', true],
    ['a query without the accents', 'Türkiye', 'turki', 'en', true],
    ['a query with accents the text lacks', 'Turkiye', 'Türki', 'en', true],
    ['any apostrophe, or none', 'Oʻzbekiston', "o'zbek", 'uz', true],
    ['a query without the apostrophe', 'Oʻzbekiston', 'ozbek', 'uz', true],
    ['spaces around the query', 'Spain', '  spa ', 'en', true],
    ['an empty query', 'Spain', '', 'en', true],
    ['the case rules of the locale', 'IŞIK', 'ışık', 'tr', true],
    ['no text that is not there', 'Spain', 'fra', 'en', false],
  ])('accepts %s', (_name, text, query, locale, expected) => {
    expect(OptionSearchExtensions.matches(text, query, locale)).toBe(expected);
  });
});

describe('OptionSearchExtensions.filter', () => {
  const options = [
    { value: 1, label: 'Spain' },
    { value: 2, label: 'Türkiye', searchText: 'Türkiye Turkey TR' },
    { value: 3, label: 404 },
  ];
  const found = (query: string) => OptionSearchExtensions.filter(options, query, 'en').map((option) => option.value);

  it('returns every option for a query of spaces', () => {
    expect(OptionSearchExtensions.filter(options, '  ', 'en')).toBe(options);
  });

  it('finds an option by its search text, else by its label, in the order given', () => {
    expect(found('turkey')).toEqual([2]);
    expect(found('i')).toEqual([1, 2]);
    expect(found('40')).toEqual([3]);
    expect(found('zz')).toEqual([]);
  });
});
