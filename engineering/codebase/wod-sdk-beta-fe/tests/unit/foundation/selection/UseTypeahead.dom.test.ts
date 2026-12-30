import { effectScope } from 'vue';
import { expect, it, vi } from 'vitest';
import { useTypeahead } from '@src/foundation/selection';

it('takes a typed letter and leaves the keys of an IME conversion, those Safari marks by key code too', () => {
  const scope = effectScope();
  const onMatch = vi.fn();
  const { onKeydown } = scope.run(() =>
    useTypeahead({ items: ['Apple', 'Banana'], getLabel: (item) => item, onMatch }),
  )!;
  expect(onKeydown(new KeyboardEvent('keydown', { key: 'b', isComposing: true }))).toBe(false);
  expect(onKeydown(new KeyboardEvent('keydown', { key: 'b', keyCode: 229 }))).toBe(false);
  expect(onMatch).not.toHaveBeenCalled();
  expect(onKeydown(new KeyboardEvent('keydown', { key: 'b' }))).toBe(true);
  expect(onMatch).toHaveBeenCalledExactlyOnceWith('Banana', 1);
  scope.stop();
});

it('writes labels and typed letters through `normalize` before it compares them', () => {
  const scope = effectScope();
  const onMatch = vi.fn();
  const normalize = (text: string): string => text.normalize('NFD').replace(/[\p{M}']/gu, '');
  const { onKeydown } = scope.run(() =>
    useTypeahead({ items: ['Zone', "Éc'ole"], getLabel: (item) => item, normalize, onMatch }),
  )!;
  const type = (key: string): boolean => onKeydown(new KeyboardEvent('keydown', { key }));

  /* A key that compares as nothing is taken, and starts no buffer: Space still goes back to the caller. */
  expect(type("'")).toBe(true);
  expect(type(' ')).toBe(false);
  expect(onMatch).not.toHaveBeenCalled();

  expect(type('e')).toBe(true);
  expect(type('c')).toBe(true);
  expect(type('o')).toBe(true);
  expect(onMatch.mock.calls.map(([item]) => item)).toEqual(["Éc'ole", "Éc'ole", "Éc'ole"]);
  scope.stop();
});
