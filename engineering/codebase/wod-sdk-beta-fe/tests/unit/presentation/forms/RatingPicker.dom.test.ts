import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, nextTick } from 'vue';
import { FormControlProvider } from '@src/foundation/primitives';
import { LocaleProvider } from '@src/foundation/i18n';
import { Field, RatingPicker } from '@src/presentation/forms';

const wrappers: Array<VueWrapper> = [];
const track = <T extends VueWrapper>(wrapper: T): T => {
  wrappers.push(wrapper);
  return wrapper;
};
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
});

function radios(wrapper: VueWrapper): Array<HTMLInputElement> {
  return wrapper.findAll('input[type=radio]').map((node) => node.element as HTMLInputElement);
}

function fills(wrapper: VueWrapper): Array<string> {
  return wrapper.findAll('[data-fill]').map((node) => node.attributes('data-fill')!);
}

/** Checks a radio the way a pointer press does, then reports the change. */
async function choose(radio: HTMLInputElement, detail = 1): Promise<void> {
  const wasChecked = radio.checked;
  radio.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail }));
  if (!wasChecked && radio.checked) radio.dispatchEvent(new Event('change', { bubbles: true }));
  await nextTick();
}

/** Presses a whole mark, whose label is what a pointer hits. */
async function press(wrapper: VueWrapper, mark: number): Promise<void> {
  (wrapper.findAll('label')[mark - 1]!.element as HTMLLabelElement).click();
  await nextTick();
}

function key(target: Element, name: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

describe('RatingPicker', () => {
  it('names one radio per mark and fills the marks up to the picked rating', async () => {
    const wrapper = track(mount(RatingPicker, { attrs: { 'aria-label': 'Quality' }, attachTo: document.body }));
    expect(wrapper.get('[role=radiogroup]').attributes('aria-label')).toBe('Quality');
    expect(radios(wrapper).map((radio) => radio.getAttribute('aria-label'))).toEqual([
      '1 of 5',
      '2 of 5',
      '3 of 5',
      '4 of 5',
      '5 of 5',
    ]);
    await choose(radios(wrapper)[2]!);
    expect(wrapper.emitted('update:modelValue')).toEqual([[3]]);
    expect(fills(wrapper)).toEqual(['full', 'full', 'full', 'empty', 'empty']);
  });

  it('splits every mark into two halves in half steps', async () => {
    const wrapper = track(mount(RatingPicker, { props: { step: 0.5, max: 3 }, attachTo: document.body }));
    expect(radios(wrapper).map((radio) => Number(radio.value))).toEqual([0.5, 1, 1.5, 2, 2.5, 3]);
    await choose(radios(wrapper)[4]!);
    expect(wrapper.emitted('update:modelValue')).toEqual([[2.5]]);
    expect(fills(wrapper)).toEqual(['full', 'full', 'partial']);
  });

  it('clears on a press of the picked mark, on Backspace, and never on a keyboard click', async () => {
    const wrapper = track(mount(RatingPicker, { props: { defaultValue: 4 }, attachTo: document.body }));
    const fourth = radios(wrapper)[3]!;
    expect(fourth.checked).toBe(true);
    await choose(fourth, 0);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    await press(wrapper, 4);
    expect(wrapper.emitted('update:modelValue')).toEqual([[null]]);
    expect(fills(wrapper)).toEqual(['empty', 'empty', 'empty', 'empty', 'empty']);
    await press(wrapper, 2);
    key(radios(wrapper)[1]!, 'Backspace');
    await nextTick();
    expect(wrapper.emitted('update:modelValue')?.slice(1)).toEqual([[2], [null]]);
  });

  it('goes back to the held rating when its owner declines a pick', async () => {
    const wrapper = track(mount(RatingPicker, { props: { modelValue: 2 }, attachTo: document.body }));
    await press(wrapper, 5);
    expect(wrapper.emitted('update:modelValue')).toEqual([[5]]);
    expect(radios(wrapper).find((radio) => radio.checked)?.value).toBe('2');
  });

  it('keeps the rating when clearing is turned off', async () => {
    const wrapper = track(
      mount(RatingPicker, { props: { defaultValue: 2, isClearable: false }, attachTo: document.body }),
    );
    await press(wrapper, 2);
    key(radios(wrapper)[1]!, 'Delete');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('previews the rating under a mouse and restores the committed one when the pointer leaves', async () => {
    const wrapper = track(mount(RatingPicker, { props: { defaultValue: 1 }, attachTo: document.body }));
    const labels = wrapper.findAll('label');
    await labels[3]!.trigger('pointermove', { pointerType: 'mouse' });
    expect(fills(wrapper)).toEqual(['full', 'full', 'full', 'full', 'empty']);
    await labels[3]!.trigger('pointermove', { pointerType: 'touch' });
    await wrapper.get('[role=radiogroup]').trigger('pointerleave');
    expect(fills(wrapper)).toEqual(['full', 'empty', 'empty', 'empty', 'empty']);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('renders a read-only rating as one image and keeps its value in the form', () => {
    const wrapper = track(
      mount(
        defineComponent({
          render: () =>
            h('form', [
              h(FormControlProvider, { isReadOnly: true }, () => h(RatingPicker, { name: 'score', defaultValue: 3 })),
            ]),
        }),
        { attachTo: document.body },
      ),
    );
    const image = wrapper.get('[role=img]');
    expect(image.attributes('aria-label')).toBe('3 of 5');
    expect(radios(wrapper)).toHaveLength(0);
    expect(new FormData(wrapper.get('form').element as HTMLFormElement).get('score')).toBe('3');
  });

  it('names a read-only rating by what it rates and its value', async () => {
    const names = (root: VueWrapper): string => {
      const image = root.get('[role=img]').element;
      const ids = image.getAttribute('aria-labelledby')?.split(' ');
      const own = image.getAttribute('aria-label') ?? '';
      if (ids === undefined) return own;
      return ids.map((id) => (id === image.id ? own : document.getElementById(id)!.textContent!.trim())).join(' ');
    };
    const labelled = track(
      mount(RatingPicker, {
        props: { defaultValue: 3, isReadOnly: true },
        attrs: { 'aria-label': 'Quality' },
        attachTo: document.body,
      }),
    );
    expect(names(labelled)).toBe('Quality 3 of 5');

    const inField = track(
      mount(
        { render: () => h(Field, { label: 'Quality' }, () => h(RatingPicker, { defaultValue: 3, isReadOnly: true })) },
        { attachTo: document.body },
      ),
    );
    await nextTick();
    expect(names(inField)).toBe('Quality 3 of 5');
  });

  it('blocks a disabled rating and leaves its value out of the form', async () => {
    const wrapper = track(
      mount(
        defineComponent({
          render: () => h('form', [h(RatingPicker, { name: 'score', defaultValue: 2, isDisabled: true })]),
        }),
        { attachTo: document.body },
      ),
    );
    const picker = wrapper.findComponent(RatingPicker);
    expect(radios(wrapper).every((radio) => radio.disabled)).toBe(true);
    radios(wrapper)[4]!.dispatchEvent(new Event('change', { bubbles: true }));
    await nextTick();
    expect(picker.emitted('update:modelValue')).toBeUndefined();
    expect(new FormData(wrapper.get('form').element as HTMLFormElement).get('score')).toBeNull();
  });

  it('submits the picked rating under its name and restores the seed on form reset', async () => {
    const wrapper = track(
      mount(defineComponent({ render: () => h('form', [h(RatingPicker, { name: 'score', defaultValue: 2 })]) }), {
        attachTo: document.body,
      }),
    );
    const form = wrapper.get('form').element as HTMLFormElement;
    await choose(radios(wrapper)[4]!);
    expect(new FormData(form).get('score')).toBe('5');
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();
    expect(radios(wrapper).find((radio) => radio.checked)?.value).toBe('2');
  });

  it('keeps max within 1–20 and localizes the value text', () => {
    const wrapper = track(
      mount(
        defineComponent({
          render: () =>
            h(LocaleProvider, { messages: { 'RatingPicker.valueText': '{value} von {max}' } }, () =>
              h(RatingPicker, { max: 40 }),
            ),
        }),
      ),
    );
    expect(radios(wrapper)).toHaveLength(20);
    expect(radios(wrapper)[0]!.getAttribute('aria-label')).toBe('1 von 20');
  });
});
