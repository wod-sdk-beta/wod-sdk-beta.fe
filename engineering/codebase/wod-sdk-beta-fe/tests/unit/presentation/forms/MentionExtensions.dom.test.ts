import { describe, expect, it } from 'vitest';
import { MentionExtensions } from '@src/presentation/forms/mentionInput/MentionExtensions';

describe('MentionExtensions.find', () => {
  it.each([
    ['@ad', 3, { start: 0, query: 'ad' }],
    ['Hi @ad', 6, { start: 3, query: 'ad' }],
    ['Hi\n@', 4, { start: 3, query: '' }],
    ['@a @b', 5, { start: 3, query: 'b' }],
    ['@ada there', 2, { start: 0, query: 'a' }],
    ['mail@ada', 8, null],
    ['@ada ', 5, null],
    ['plain', 5, null],
  ])('reads %j at %i', (text, caret, mention) => {
    expect(MentionExtensions.find(text, caret, '@')).toEqual(mention);
  });
});

describe('MentionExtensions.insert', () => {
  it('replaces the typed mention with the pick and a space, the caret past both', () => {
    expect(MentionExtensions.insert('Hi @a', { start: 3, query: 'a' }, 5, '@Ada')).toEqual({
      text: 'Hi @Ada ',
      caret: 8,
    });
  });

  it('adds no second space before one that is already there', () => {
    expect(MentionExtensions.insert('@a now', { start: 0, query: 'a' }, 2, '@Ada')).toEqual({
      text: '@Ada now',
      caret: 4,
    });
  });
});
