import { afterEach, describe, expect, it } from 'vitest';
import { h, nextTick, ref, type Component } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { Temporal } from 'temporal-polyfill';
import {
  DateInput,
  DateTimeInput,
  EmailInput,
  Field,
  MaskedInput,
  MentionInput,
  NumberInput,
  PinInput,
  SearchInput,
  TelInput,
  TextAreaInput,
  TextInput,
  TimeInput,
  UrlInput,
} from '@src/presentation/forms';
import { FieldErrorCallout } from '@src/presentation/feedback';

const wrappers: VueWrapper[] = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
});
function track<T extends VueWrapper>(wrapper: T): T {
  wrappers.push(wrapper);
  return wrapper;
}

describe('v-model bound to a ref that starts undefined (FE3-01 at the control level)', () => {
  it.each([
    ['TextInput', TextInput, 'input'],
    ['EmailInput', EmailInput, 'input'],
    ['UrlInput', UrlInput, 'input'],
    ['TelInput', TelInput, 'input'],
    ['SearchInput', SearchInput, 'input'],
    ['TextAreaInput', TextAreaInput, 'textarea'],
    ['MaskedInput', MaskedInput, 'input'],
  ] as const)('%s shows a later parent write', async (_name, component, selector) => {
    const model = ref<string | undefined>(undefined);
    const wrapper = track(
      mount({
        render: () =>
          h(component as Component, {
            ...(component === MaskedInput ? { mask: '######' } : {}),
            modelValue: model.value,
            'onUpdate:modelValue': (next: string) => {
              model.value = next;
            },
          }),
      }),
    );

    model.value = 'loaded';
    await nextTick();
    expect((wrapper.get(selector).element as HTMLInputElement).value).toBe('loaded');
  });
});

describe('temporal inputs — a blur without an edit is not a change (FE3-03)', () => {
  it('DateInput emits nothing when the reader only tabs through', async () => {
    const wrapper = track(mount(DateInput, { props: { modelValue: Temporal.PlainDate.from('2026-03-04') } }));
    await wrapper.get('input').trigger('focus');
    await wrapper.get('input').trigger('blur');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('DateInput emits nothing when the typed date equals the model', async () => {
    const wrapper = track(mount(DateInput, { props: { modelValue: Temporal.PlainDate.from('2026-03-04') } }));
    await wrapper.get('input').setValue(' 2026-03-04 ');
    await wrapper.get('input').trigger('blur');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('TimeInput keeps seconds and emits nothing on a blur', async () => {
    const value = Temporal.PlainTime.from('10:00:30');
    const wrapper = track(mount(TimeInput, { props: { modelValue: value } }));
    const input = wrapper.get('input');
    expect((input.element as HTMLInputElement).value).toBe('10:00:30');
    await input.trigger('blur');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('TimeInput accepts a typed time with seconds', async () => {
    const wrapper = track(mount(TimeInput));
    await wrapper.get('input').setValue('10:00:30');
    await wrapper.get('input').trigger('blur');
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]?.toString()).toBe('10:00:30');
  });

  it('DateTimeInput keeps the seconds of 10:00:30 through a blur', async () => {
    const value = Temporal.PlainDateTime.from('2026-03-04T10:00:30');
    const wrapper = track(mount(DateTimeInput, { props: { modelValue: value } }));
    const input = wrapper.get('input[type=text]');
    expect((input.element as HTMLInputElement).value).toBe('2026-03-04 10:00:30');
    await input.trigger('blur');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('DateTimeInput still emits a real edit', async () => {
    const value = Temporal.PlainDateTime.from('2026-03-04T10:00:30');
    const wrapper = track(mount(DateTimeInput, { props: { modelValue: value } }));
    await wrapper.get('input[type=text]').setValue('2026-03-04 11:15');
    await wrapper.get('input[type=text]').trigger('blur');
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]?.toString()).toBe('2026-03-04T11:15:00');
  });
});

describe('native date and time inputs rewrite nothing for a custom or missing validity (FE3-22)', () => {
  it('DateInput emits null for a cleared required field', async () => {
    const wrapper = track(
      mount(DateInput, {
        props: { isNative: true, isRequired: true, modelValue: Temporal.PlainDate.from('2026-03-04') },
      }),
    );
    const input = wrapper.get('input');
    (input.element as HTMLInputElement).value = '';
    await input.trigger('input');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([null]);
  });

  it('TimeInput still follows an edit while a custom validity error is set', async () => {
    const wrapper = track(mount(TimeInput, { props: { isNative: true } }));
    const input = wrapper.get('input').element as HTMLInputElement;
    input.setCustomValidity('Taken');
    input.value = '09:30';
    await wrapper.get('input').trigger('input');
    expect(input.value).toBe('09:30');
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]?.toString()).toBe('09:30:00');
  });

  it('DateTimeInput still follows an edit while a custom validity error is set', async () => {
    const wrapper = track(mount(DateTimeInput, { props: { isNative: true } }));
    const input = wrapper.get('input').element as HTMLInputElement;
    input.setCustomValidity('Taken');
    input.value = '2026-03-04T09:30';
    await wrapper.get('input').trigger('input');
    expect(input.value).toBe('2026-03-04T09:30');
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]?.toString()).toBe('2026-03-04T09:30:00');
  });
});

describe('MaskedInput and PinInput show what the model holds (FE3-04)', () => {
  it('MaskedInput removes a rejected character from the screen', async () => {
    const wrapper = track(
      mount(MaskedInput, { props: { mask: '###-###', defaultValue: '123' }, attachTo: document.body }),
    );
    const input = wrapper.get('input').element as HTMLInputElement;
    input.value = '123x';
    input.setSelectionRange(4, 4);
    await wrapper.get('input').trigger('input');
    /* The mask adds its pending literal after the digits; what matters is that the screen and the model agree. */
    expect(input.value).not.toContain('x');
    expect(input.value).toBe(String(wrapper.emitted('update:modelValue')?.at(-1)?.[0]));
    expect(input.selectionStart).toBe(input.value.length);
  });

  it('MaskedInput keeps the caret in place when editing in the middle', async () => {
    const wrapper = track(
      mount(MaskedInput, { props: { mask: '###-###', defaultValue: '123-456' }, attachTo: document.body }),
    );
    const input = wrapper.get('input').element as HTMLInputElement;
    /* The reader types `9` after the first digit: `1923-456` with the caret after the `9`. */
    input.value = '1923-456';
    input.setSelectionRange(2, 2);
    await wrapper.get('input').trigger('input');
    expect(input.value).toBe('192-345');
    expect(input.selectionStart).toBe(2);
  });

  it('PinInput empties a cell that took a rejected character', async () => {
    const wrapper = track(mount(PinInput, { props: { length: 4 } }));
    const cell = wrapper.findAll('input')[0]!;
    (cell.element as HTMLInputElement).value = 'x';
    await cell.trigger('input');
    expect((cell.element as HTMLInputElement).value).toBe('');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });
});

describe('MentionInput leaves IME composition alone (FE3-09)', () => {
  const people = [
    { value: 'ada', label: 'Ada Lovelace' },
    { value: 'alan', label: 'Alan Turing' },
  ];

  async function mountOpen(): Promise<{ wrapper: VueWrapper; area: HTMLTextAreaElement }> {
    const wrapper = track(
      mount(MentionInput, { props: { options: people }, attrs: { 'aria-label': 'Comment' }, attachTo: document.body }),
    );
    const area = wrapper.get('textarea').element as HTMLTextAreaElement;
    area.value = '@a';
    area.setSelectionRange(2, 2);
    area.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    return { wrapper, area };
  }

  it('does not pick a mention on the Enter that confirms a conversion', async () => {
    const { wrapper, area } = await mountOpen();
    const event = new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true });
    area.dispatchEvent(event);
    await nextTick();
    expect(event.defaultPrevented).toBe(false);
    expect(wrapper.emitted('mention')).toBeUndefined();
  });

  it('does not emit half-composed text, and commits it on compositionend', async () => {
    const wrapper = track(mount(MentionInput, { props: { options: people }, attrs: { 'aria-label': 'Comment' } }));
    const area = wrapper.get('textarea').element as HTMLTextAreaElement;
    area.value = 'に';
    area.dispatchEvent(new InputEvent('input', { isComposing: true, bubbles: true }));
    await nextTick();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    area.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    await nextTick();
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['に']);
  });
});

describe('a field error is not an assertive live region (FE3-10)', () => {
  it('renders the error text without role=alert, and a consumer role still applies', async () => {
    const wrapper = track(mount({ render: () => h(Field, { label: 'Name', error: 'Required' }, () => h(TextInput)) }));
    await nextTick();
    expect(wrapper.find('[role=alert]').exists()).toBe(false);
    expect(wrapper.text()).toContain('Required');

    const own = track(mount(FieldErrorCallout, { props: { message: 'Taken' }, attrs: { role: 'status' } }));
    expect(own.attributes('role')).toBe('status');
  });
});

describe('NumberInput steppers (FE3-14)', () => {
  it('takes the steppers out of the tab order and grows them on a coarse pointer', () => {
    const wrapper = track(mount(NumberInput));
    const steppers = wrapper.findAll('button');
    expect(steppers).toHaveLength(2);
    for (const stepper of steppers) {
      expect(stepper.attributes('tabindex')).toBe('-1');
      expect(stepper.classes()).toContain('pointer-coarse:after:absolute');
      expect(stepper.classes()).toContain('pointer-coarse:after:-inset-x-2.5');
      expect(stepper.classes()).toContain('pointer-coarse:after:-inset-y-2');
    }
    expect(wrapper.get('input').classes()).toContain('pointer-coarse:pr-18');
  });
});
