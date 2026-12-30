import { describe, expect, it } from 'vitest';
import { Key, KeyExtensions } from '@src/foundation/dom';

const press = (key: string): KeyboardEvent => ({ key }) as KeyboardEvent;

describe('KeyExtensions', () => {
  it('activates on Enter and Space only', () => {
    const activating = Object.values(Key).filter((key) => KeyExtensions.isActivation(press(key)));
    expect(activating).toEqual([Key.Space, Key.Enter]);
    expect(KeyExtensions.isActivation(press('a'))).toBe(false);
  });

  it('leaves the keys of an IME conversion to it, with the Enter Safari marks by key code alone', () => {
    const enter = { key: Key.Enter, isComposing: false, keyCode: 13 } as KeyboardEvent;
    expect(KeyExtensions.isComposing(enter)).toBe(false);
    expect(KeyExtensions.isComposing({ ...enter, isComposing: true })).toBe(true);
    expect(KeyExtensions.isComposing({ ...enter, keyCode: 229 })).toBe(true);
  });

  it('tells a modifier from the key it modifies', () => {
    const modifiers = Object.values(Key).filter((key) => KeyExtensions.isModifier(press(key)));
    expect(modifiers.sort()).toEqual([Key.Alt, Key.Control, Key.Meta, Key.Shift]);
    expect(KeyExtensions.isModifier(press('AltGraph' as Key))).toBe(true);
    expect(KeyExtensions.isModifier(press('CapsLock' as Key))).toBe(true);
  });

  it('swaps the arrows of a row that reads right to left', () => {
    expect(KeyExtensions.inlineKeys(false)).toEqual({ next: Key.ArrowRight, previous: Key.ArrowLeft });
    expect(KeyExtensions.inlineKeys(true)).toEqual({ next: Key.ArrowLeft, previous: Key.ArrowRight });
  });
});
