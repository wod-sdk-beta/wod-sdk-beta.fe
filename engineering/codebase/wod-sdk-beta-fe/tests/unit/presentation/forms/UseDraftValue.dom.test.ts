import { beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, ref, shallowRef } from 'vue';
import { useControlled } from '@src/foundation/state';
import { useDraftValue } from '@src/presentation/forms/UseDraftValue';

interface Amount {
  readonly units: number;
}

const format = (amount: Amount | null): string => (amount ? `${amount.units} pcs` : '');
const parse = (text: string): Amount | null => {
  const units = Number.parseInt(text, 10);
  return Number.isNaN(units) ? null : { units };
};

const onChange = vi.fn();
const onInvalid = vi.fn();
beforeEach(() => {
  onChange.mockReset();
  onInvalid.mockReset();
});

/** Creates a draft over an amount of at most 100, uncontrolled unless `model` is given. */
function createDraft(model?: { value: Amount | null }) {
  const isInactive = ref(false);
  const draft = effectScope().run(() => {
    const controlled = useControlled<Amount | null>({
      controlled: () => model?.value,
      default: { units: 1 },
      onChange,
    });
    return useDraftValue<Amount>({
      controlled,
      format,
      parse,
      isAllowed: ({ units }) => units <= 100,
      isSame: (left, right) => left?.units === right?.units,
      isInactive,
      onInvalid,
    });
  })!;
  const type = (text: string): void => {
    const input = document.createElement('input');
    input.value = text;
    draft.onInput({ defaultPrevented: false, target: input } as unknown as Event);
  };
  return { draft, type, isInactive };
}

const enter = (init: KeyboardEventInit = {}): KeyboardEvent =>
  new KeyboardEvent('keydown', { key: 'Enter', cancelable: true, ...init });

describe('useDraftValue', () => {
  it('commits typed text on blur and writes it back in the value format', () => {
    const { draft, type } = createDraft();
    expect(draft.text).toBe('1 pcs');
    type('7');
    expect(onChange).not.toHaveBeenCalled();
    draft.onBlur();
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ units: 7 });
    expect(draft.text).toBe('7 pcs');
  });

  it('commits on Enter alone, outside a composition, and keeps the form from submitting', () => {
    const { draft, type } = createDraft();
    type('7');
    draft.onKeydown(new KeyboardEvent('keydown', { key: 'a' }));
    draft.onKeydown(enter({ isComposing: true }));
    expect(onChange).not.toHaveBeenCalled();
    const event = enter();
    draft.onKeydown(event);
    expect(event.defaultPrevented).toBe(true);
    expect(onChange).toHaveBeenCalledOnce();
  });

  it('commits nothing for unchanged text or an equal value', () => {
    const { draft, type } = createDraft();
    draft.onBlur();
    type('1');
    draft.onBlur();
    expect(onChange).not.toHaveBeenCalled();
    expect(draft.text).toBe('1 pcs');
  });

  it('clears the value with empty text', () => {
    const { draft, type } = createDraft();
    type('  ');
    draft.onBlur();
    expect(onChange).toHaveBeenCalledExactlyOnceWith(null);
    expect(draft.text).toBe('');
  });

  it.each(['abc', '500'])('keeps "%s" on screen as invalid until the reader types again', (text) => {
    const { draft, type } = createDraft();
    type(text);
    draft.onBlur();
    expect(onInvalid).toHaveBeenCalledExactlyOnceWith(text);
    expect(onChange).not.toHaveBeenCalled();
    expect([draft.text, draft.isInvalid]).toEqual([text, true]);
    type('5');
    expect(draft.isInvalid).toBe(false);
  });

  it('refuses typing and committing while the value is locked', () => {
    const { draft, type, isInactive } = createDraft();
    type('7');
    isInactive.value = true;
    draft.onBlur();
    type('8');
    expect(onChange).not.toHaveBeenCalled();
    expect(draft.text).toBe('7');
  });

  it('follows a new value from outside, and keeps the draft when an equal one arrives', async () => {
    const model = shallowRef<Amount | null>({ units: 2 });
    const { draft, type } = createDraft(model);
    type('9');
    model.value = { units: 2 };
    await nextTick();
    expect(draft.text).toBe('9');
    model.value = { units: 3 };
    await nextTick();
    expect(draft.text).toBe('3 pcs');
  });

  it('shows the model again when its owner declines a commit, unless the reader types on', async () => {
    const { draft, type } = createDraft(shallowRef<Amount | null>({ units: 2 }));
    type('9');
    draft.onBlur();
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ units: 9 });
    await nextTick();
    expect(draft.text).toBe('2 pcs');
    type('8');
    draft.onBlur();
    type('80');
    await nextTick();
    expect(draft.text).toBe('80');
  });

  it('restores the committed text, and resets to the default', async () => {
    const { draft, type } = createDraft();
    type('abc');
    draft.onBlur();
    draft.restore();
    expect([draft.text, draft.isInvalid]).toEqual(['1 pcs', false]);
    type('7');
    draft.onBlur();
    await nextTick();
    draft.reset();
    await nextTick();
    expect(onChange).toHaveBeenLastCalledWith({ units: 1 });
    expect(draft.text).toBe('1 pcs');
  });

  it('commits a native value on every change but a half-typed one, bounds left to validation', () => {
    const { draft } = createDraft();
    const change = (value: string, badInput = false): void =>
      draft.onNativeInput({ defaultPrevented: false, target: { value, validity: { badInput } } } as unknown as Event);
    change('', true);
    expect(onChange).not.toHaveBeenCalled();
    change('500');
    change('');
    expect(onChange.mock.calls).toEqual([[{ units: 500 }], [null]]);
  });

  it('puts a native input back when the owner declines what it holds', async () => {
    const { draft } = createDraft(shallowRef<Amount | null>({ units: 2 }));
    const input = document.createElement('input');
    input.value = '9';
    input.addEventListener('input', draft.onNativeInput);
    input.dispatchEvent(new Event('input'));
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ units: 9 });
    await nextTick();
    expect(input.value).toBe('2 pcs');
  });
});
