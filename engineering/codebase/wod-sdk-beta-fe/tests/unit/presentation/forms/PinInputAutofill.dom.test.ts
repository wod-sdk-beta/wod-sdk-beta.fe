import { afterEach, describe, expect, it } from 'vitest';
import { h } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { FormControlProvider } from '@src/foundation/primitives';
import { PinInput } from '@src/presentation/forms/pinInput';

/* The F5 P11 audit (FE3-24): a one-time code an autofill drops into one cell spreads over every cell, the way a paste
   does, and the control takes `isReadOnly` and `isRequired` of its own. */

const wrappers: VueWrapper[] = [];

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
});

function mountPin(props: Record<string, unknown> = {}): VueWrapper {
  const wrapper = mount(PinInput, { props, attachTo: document.body });
  wrappers.push(wrapper);
  return wrapper;
}

const cells = (wrapper: VueWrapper): HTMLInputElement[] =>
  wrapper.findAll('input[autocomplete=one-time-code]').map((node) => node.element as HTMLInputElement);

async function insert(cell: HTMLInputElement, text: string): Promise<void> {
  cell.value = text;
  cell.dispatchEvent(new Event('input', { bubbles: true }));
  await Promise.resolve();
}

describe('a one-time code from autofill', () => {
  it('a one-time code inserted into one cell fills every cell', async () => {
    const wrapper = mountPin();
    await insert(cells(wrapper)[0]!, '123456');
    await wrapper.vm.$nextTick();
    expect(cells(wrapper).map((cell) => cell.value)).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['123456']);
    expect(wrapper.emitted('complete')?.at(-1)).toEqual(['123456']);
  });

  it('a code inserted into a later cell still fills from the first', async () => {
    const wrapper = mountPin();
    await insert(cells(wrapper)[2]!, '987654');
    await wrapper.vm.$nextTick();
    expect(cells(wrapper).map((cell) => cell.value)).toEqual(['9', '8', '7', '6', '5', '4']);
  });

  it('a code drops the characters the type rejects and stops at the length', async () => {
    const wrapper = mountPin({ length: 4 });
    await insert(cells(wrapper)[0]!, '1a2b3c4d5');
    await wrapper.vm.$nextTick();
    expect(cells(wrapper).map((cell) => cell.value)).toEqual(['1', '2', '3', '4']);
  });

  it('a typed character still fills its own cell and moves on', async () => {
    const wrapper = mountPin();
    await insert(cells(wrapper)[0]!, '7');
    await wrapper.vm.$nextTick();
    expect(cells(wrapper).map((cell) => cell.value)).toEqual(['7', '', '', '', '', '']);
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['7']);
  });
});

describe('PinInput isReadOnly and isRequired', () => {
  it('the isReadOnly prop blocks input', async () => {
    const wrapper = mountPin({ isReadOnly: true });
    expect(cells(wrapper).every((cell) => cell.readOnly)).toBe(true);
    await insert(cells(wrapper)[0]!, '123456');
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(wrapper.attributes('isreadonly')).toBeUndefined();
  });

  it('the isRequired prop marks the first cell required', () => {
    const required = cells(mountPin({ isRequired: true }));
    expect(required[0]!.getAttribute('aria-required')).toBe('true');
    expect(required.slice(1).map((cell) => cell.getAttribute('aria-required'))).toEqual([null, null, null, null, null]);
    expect(cells(mountPin())[0]!.getAttribute('aria-required')).toBeNull();
  });

  it('a set prop wins over the surrounding field', () => {
    const wrapper = mount(
      () =>
        h(FormControlProvider, { isRequired: true, isReadOnly: true }, () =>
          h(PinInput, { isRequired: false, isReadOnly: false }),
        ),
      { attachTo: document.body },
    );
    wrappers.push(wrapper);
    const found = cells(wrapper);
    expect(found[0]!.getAttribute('aria-required')).toBeNull();
    expect(found.every((cell) => !cell.readOnly)).toBe(true);
    const inherited = mount(() => h(FormControlProvider, { isRequired: true, isReadOnly: true }, () => h(PinInput)), {
      attachTo: document.body,
    });
    wrappers.push(inherited);
    expect(cells(inherited)[0]!.getAttribute('aria-required')).toBe('true');
    expect(cells(inherited).every((cell) => cell.readOnly)).toBe(true);
  });
});
