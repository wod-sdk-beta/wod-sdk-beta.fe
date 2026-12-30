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

/** Waits until the owner's answer is written in: a task after the edit ended. */
const answered = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 5));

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

/** Mounts a native input over a draft, in focus; `write` types into it, `badInput` standing for text it cannot read. */
function createNative(model?: { value: Amount | null }) {
  const { draft, isInactive } = createDraft(model);
  const input = document.createElement('input');
  document.body.append(input);
  input.addEventListener('input', draft.onNativeInput);
  input.addEventListener('blur', draft.onNativeBlur);
  input.addEventListener('keydown', draft.onNativeKeydown);
  input.focus();
  const write = (text: string, badInput = false): void => {
    Object.defineProperty(input, 'validity', { configurable: true, value: { badInput } });
    input.value = text;
    input.dispatchEvent(new Event('input'));
  };
  return { draft, input, isInactive, write };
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

  it.each(['abc', '500'])('keeps "%s" on screen as invalid over the value held, reported once', (text) => {
    const { draft, type } = createDraft();
    type(text);
    draft.onBlur();
    draft.onBlur();
    type(`${text}0`);
    type(text);
    draft.onBlur();
    expect(onInvalid).toHaveBeenCalledExactlyOnceWith(text);
    expect(onChange).not.toHaveBeenCalled();
    expect([draft.text, draft.heldText, draft.isInvalid]).toEqual([text, '1 pcs', true]);
  });

  it('stays invalid until the text reads as a value or is empty', () => {
    const { draft, type } = createDraft();
    const refuse = (text: string): void => {
      type(text);
      draft.onBlur();
      expect(draft.isInvalid).toBe(true);
    };
    refuse('abc');
    type('abcd');
    expect(draft.isInvalid).toBe(true);
    type('5');
    expect(draft.isInvalid).toBe(false);
    refuse('500');
    type('');
    expect(draft.isInvalid).toBe(false);
    draft.onBlur();
    expect(onChange.mock.calls).toEqual([[null]]);
  });

  it('drops refused text for a value from outside, and as the value locks', async () => {
    const model = shallowRef<Amount | null>({ units: 2 });
    const { draft, type, isInactive } = createDraft(model);
    type('abc');
    draft.onBlur();
    model.value = null;
    await nextTick();
    expect([draft.text, draft.isInvalid]).toEqual(['', false]);
    type('abc');
    draft.onBlur();
    isInactive.value = true;
    await nextTick();
    expect([draft.text, draft.isInvalid]).toEqual(['', false]);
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
    expect(draft.text, 'a submit of the same key would send the value from before').toBe('9 pcs');
    await answered();
    expect(draft.text).toBe('2 pcs');
    type('8');
    draft.onBlur();
    type('80');
    await answered();
    expect(draft.text).toBe('80');
  });

  it('restores the committed text, and resets to the default', async () => {
    const { draft, type } = createDraft();
    type('abc');
    draft.restore();
    expect([draft.text, draft.isInvalid]).toEqual(['1 pcs', false]);
    type('abc');
    draft.onBlur();
    await nextTick();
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

  it('keeps the text typed on over an answer that comes late', async () => {
    const model = shallowRef<Amount | null>({ units: 2 });
    const { draft, type } = createDraft(model);
    type('9');
    draft.onBlur();
    type('91');
    model.value = { units: 9 };
    await nextTick();
    expect(draft.text).toBe('91');
    draft.onBlur();
    expect(onChange).toHaveBeenLastCalledWith({ units: 91 });
  });

  it('commits a native value on every change it can read, bounds left to validation, and nothing for one it cannot', () => {
    const { write } = createNative();
    write('', true);
    expect(onChange).not.toHaveBeenCalled();
    write('500');
    write('');
    expect(onChange.mock.calls).toEqual([[{ units: 500 }], [null]]);
  });

  it('keeps the last value it read when a native input is left unreadable', () => {
    const { draft, input, write } = createNative();
    write('3');
    write('', true);
    input.blur();
    expect(onChange.mock.calls).toEqual([[{ units: 3 }]]);
    expect(onInvalid).toHaveBeenCalledExactlyOnceWith('');
    expect(draft.isInvalid).toBe(true);
  });

  it('writes the answer of the owner into a native input as the edit ends, never before', async () => {
    const { input, write } = createNative(shallowRef<Amount | null>({ units: 2 }));
    write('9');
    await nextTick();
    expect(input.value).toBe('9');
    const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
    input.dispatchEvent(enter);
    await answered();
    expect([input.value, enter.defaultPrevented]).toEqual(['2 pcs', false]);
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ units: 9 });
  });

  it('waits for no blur of one the keyboard is not in', async () => {
    const { input, write } = createNative(shallowRef<Amount | null>({ units: 2 }));
    input.blur();
    write('9');
    await answered();
    expect(input.value).toBe('2 pcs');
  });

  it('leaves a value alone that a native input was only visited with', () => {
    const { input } = createNative(shallowRef<Amount | null>({ units: 2 }));
    /* The browser shows nothing for a text finer than it reads. */
    input.value = '';
    input.blur();
    expect(onChange).not.toHaveBeenCalled();
  });
});
