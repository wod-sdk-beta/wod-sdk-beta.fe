import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { Clock } from 'lucide-vue-next';
import { defineComponent, h, reactive, useTemplateRef } from 'vue';
import { useControlled } from '@src/foundation/state';
import TypedPopoverInput, { NativePickerType } from '@src/presentation/forms/TypedPopoverInput.vue';
import { useDraftValue } from '@src/presentation/forms/UseDraftValue';
import { useFieldControl, type FieldControlProps } from '@src/presentation/forms/UseFieldControl';
import { settle } from '../../../support/Async';

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

/** Mounts a field over an upper-case code of two letters inside a form. */
function mountField(input: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) {
  const flags = reactive<{ -readonly [K in keyof FieldControlProps]: FieldControlProps[K] }>({});
  const onChange = vi.fn();
  const handle: { el: () => HTMLElement | null | undefined } = { el: () => undefined };
  const Code = defineComponent({
    inheritAttrs: false,
    setup() {
      const control = useFieldControl(flags, { owned: ['value'], isHost: true });
      const draft = useDraftValue<string>({
        controlled: useControlled<string | null>({ controlled: undefined, default: 'UZ', onChange }),
        format: (value) => value ?? '',
        parse: (text) => (/^[A-Z]{2}$/.test(text) ? text : null),
        isInactive: () => control.isInactive,
        onInvalid: () => undefined,
      });
      const inner = useTemplateRef<{ el: HTMLElement | null }>('inner');
      handle.el = () => inner.value?.el;
      return () =>
        h(
          TypedPopoverInput,
          {
            ref: 'inner',
            control,
            draft,
            icon: Clock,
            openLabel: 'Choose',
            invalidMessage: 'Enter a country',
            placeholder: 'XX',
            class: 'w-40',
            ...input,
          },
          {
            panel: ({ close }: { close: () => void }) => h('button', { 'data-pick': '', onClick: close }, 'Pick'),
            default: () => h('input', { type: 'hidden', name: 'extra' }),
          },
        );
    },
  });
  const wrapper = mount({ render: () => h('form', [h(Code, attrs)]) }, { attachTo: document.body });
  return { wrapper, flags, onChange, handle, input: wrapper.get<HTMLInputElement>('input:not([type=hidden])') };
}

const panel = (): HTMLElement => document.querySelector<HTMLElement>('[data-pick]')!;

describe('TypedPopoverInput', () => {
  it('commits typed text on blur, after the caller listener, and marks text that is no value', async () => {
    const onBlur = vi.fn();
    const { input, onChange } = mountField({}, { onBlur, title: 'Country' });
    expect(input.attributes()).toMatchObject({
      type: 'text',
      placeholder: 'XX',
      autocomplete: 'off',
      title: 'Country',
    });
    await input.setValue('KZ');
    await input.trigger('blur');
    expect(onBlur).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledExactlyOnceWith('KZ');
    await input.setValue('nope');
    await input.trigger('blur');
    expect(input.attributes('aria-invalid')).toBe('true');
    expect(input.classes()).toContain('border-destructive-soft-foreground');
  });

  it('hands a native picker no flex box, in which Chrome puts the icon right after the text', () => {
    const { input } = mountField({ nativeType: NativePickerType.Date });
    expect(input.classes()).toContain('grid');
    expect(input.classes()).not.toContain('flex');
  });

  it('opens the panel from its named button and closes it from the panel', async () => {
    const { wrapper } = mountField();
    const button = wrapper.get('button[aria-label="Choose"]');
    await button.trigger('click');
    await settle();
    expect(button.attributes('aria-expanded')).toBe('true');
    panel().click();
    await settle();
    expect(button.attributes('aria-expanded')).toBe('false');
  });

  it('disables the button and closes an open panel once the value locks', async () => {
    const { wrapper, flags } = mountField();
    const button = wrapper.get<HTMLButtonElement>('button[aria-label="Choose"]');
    await button.trigger('click');
    await settle();
    flags.isReadOnly = true;
    await settle();
    expect(button.attributes('aria-expanded')).toBe('false');
    expect(button.element.disabled).toBe(true);
    expect(wrapper.get<HTMLInputElement>('input').element.readOnly).toBe(true);
  });

  it('drops an unfinished draft on a form reset', async () => {
    const { wrapper, input } = mountField();
    await input.setValue('nope');
    await input.trigger('blur');
    wrapper.get<HTMLFormElement>('form').element.reset();
    await settle();
    expect(input.element.value).toBe('UZ');
    expect(input.attributes('aria-invalid')).toBeUndefined();
  });

  it('hands over to a native picker, with its bounds and no panel button', () => {
    const { wrapper, input } = mountField({ nativeType: NativePickerType.Time, min: '08:00', max: '18:00', step: 300 });
    expect(input.attributes()).toMatchObject({ type: 'time', min: '08:00', max: '18:00', step: '300' });
    expect(wrapper.find('button').exists()).toBe(false);
  });

  it('sizes its box by the caller class, holds the default slot and exposes the input', () => {
    const { wrapper, input, handle } = mountField();
    const box = wrapper.get('form > div');
    expect(box.classes()).toEqual(['relative', 'w-40']);
    expect(box.find('input[name=extra]').exists()).toBe(true);
    expect(handle.el()).toBe(input.element);
  });
});
