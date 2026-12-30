import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { ChevronDown } from 'lucide-vue-next';
import { defineComponent, h, nextTick, useTemplateRef, type VNodeChild } from 'vue';
import { Field } from '@src/presentation/forms/field';
import PickerTrigger from '@src/presentation/forms/PickerTrigger.vue';
import { useFieldControl, type FieldControlProps } from '@src/presentation/forms/UseFieldControl';
import { Popover } from '@src/presentation/overlays';

interface TriggerSetup {
  readonly control?: FieldControlProps;
  readonly attrs?: Record<string, unknown>;
  readonly trigger?: Record<string, unknown>;
  readonly field?: Record<string, unknown>;
  readonly slot?: () => VNodeChild;
}

async function mountTrigger({ control: props = {}, attrs, trigger, field, slot = () => 'Paris' }: TriggerSetup = {}) {
  const handle: { el: () => HTMLElement | null | undefined } = { el: () => undefined };
  const Picker = defineComponent({
    inheritAttrs: false,
    setup() {
      const control = useFieldControl(props, { hasReadOnlyHint: true });
      const inner = useTemplateRef<{ el: HTMLElement | null }>('inner');
      handle.el = () => inner.value?.el;
      return () => h(Popover, null, () => h(PickerTrigger, { ref: 'inner', control, ...trigger }, slot));
    },
  });
  const render = () => h(Picker, attrs);
  const wrapper = mount(
    { render: () => h('div', [field ? h(Field, { label: 'City', ...field }, render) : render()]) },
    { attachTo: document.body },
  );
  await nextTick();
  await nextTick();
  return { button: wrapper.get<HTMLButtonElement>('button'), wrapper, handle };
}

describe('PickerTrigger', () => {
  it('opens the popover and exposes its button', async () => {
    const { button, handle } = await mountTrigger();
    expect(handle.el()).toBe(button.element);
    await button.trigger('click');
    expect(button.attributes('aria-expanded')).toBe('true');
  });

  it('shows the value with an icon, muted while empty', async () => {
    const { button } = await mountTrigger({ trigger: { icon: ChevronDown, isEmpty: true } });
    expect(button.text()).toBe('Paris');
    expect(button.get('span').classes()).toContain('text-muted-foreground');
    expect(button.find('svg').exists()).toBe(true);
    const picked = await mountTrigger();
    expect(picked.button.get('span').classes()).not.toContain('text-muted-foreground');
    expect(picked.button.find('svg').exists()).toBe(false);
  });

  it('carries the wiring of its field', async () => {
    const { button, wrapper } = await mountTrigger({ field: { error: 'Pick a city' } });
    const label = wrapper.get('label');
    expect(button.attributes('id')).toBe(label.attributes('for'));
    expect(button.attributes('aria-labelledby')).toBe(`${label.attributes('id')} ${button.attributes('id')}`);
    expect(button.attributes('aria-invalid')).toBe('true');
    expect(document.getElementById(button.attributes('aria-describedby')!)?.textContent).toContain('Pick a city');
  });

  it('keeps the label alone for a combobox, whose value is read apart from its name', async () => {
    const { button, wrapper } = await mountTrigger({ field: {}, attrs: { role: 'combobox' } });
    expect(button.attributes('aria-labelledby')).toBe(wrapper.get('label').attributes('id'));
  });

  it('takes no name of its own past the one the caller gives it', async () => {
    const { button } = await mountTrigger({ field: {}, control: {}, attrs: { 'aria-label': 'City' } });
    expect(button.attributes('aria-labelledby')).toBeUndefined();
    expect(button.attributes('aria-label')).toBe('City');
  });

  it('keeps a read-only trigger focusable, described and shut', async () => {
    const { button } = await mountTrigger({ control: { isReadOnly: true } });
    expect(button.element.disabled).toBe(false);
    expect(button.attributes('data-readonly')).toBe('true');
    expect(document.getElementById(button.attributes('aria-describedby')!)?.textContent).toBe('Read only');
    await button.trigger('click');
    expect(button.attributes('aria-expanded')).toBe('false');
  });

  it('disables the button without the read-only description', async () => {
    const { button } = await mountTrigger({ control: { isDisabled: true, isReadOnly: true } });
    expect(button.element.disabled).toBe(true);
    expect(button.attributes('data-readonly')).toBeUndefined();
    expect(button.attributes('aria-describedby')).toBeUndefined();
  });

  it('takes the picker attributes, then its own, and calls the listeners of both', async () => {
    const onPicker = vi.fn();
    const onTrigger = vi.fn();
    const { button } = await mountTrigger({
      attrs: { title: 'From the picker', 'data-testid': 'city', onClick: onPicker },
      trigger: { title: 'From the trigger', class: 'w-40', onClick: onTrigger },
    });
    expect(button.attributes()).toMatchObject({ title: 'From the trigger', 'data-testid': 'city' });
    expect(button.classes()).toContain('w-40');
    expect(button.classes()).not.toContain('w-full');
    await button.trigger('click');
    expect([onPicker, onTrigger].map((listener) => listener.mock.calls.length)).toEqual([1, 1]);
  });

  it('wires the slot element itself when as-child, without the field look', async () => {
    const { button, wrapper, handle } = await mountTrigger({
      control: { id: 'mood', isReadOnly: true },
      trigger: { asChild: true, icon: ChevronDown },
      slot: () => h('button', { class: 'emoji' }, 'Happy'),
    });
    expect(wrapper.findAll('button')).toHaveLength(1);
    expect(button.attributes('id')).toBe('mood');
    expect(button.classes()).toEqual(['emoji']);
    expect(button.find('svg').exists()).toBe(false);
    expect(handle.el()).toBe(button.element);
    await button.trigger('click');
    expect(button.attributes('aria-expanded')).toBe('false');
  });

  it('describes a required trigger, which has no aria-required', async () => {
    const { button } = await mountTrigger({ field: { isRequired: true } });
    expect(button.attributes('aria-required')).toBeUndefined();
    expect(document.getElementById(button.attributes('aria-describedby')!)?.textContent?.trim()).toBe('Required');
  });

  it('empties the picker with a button beside the trigger, which takes the focus back', async () => {
    const onClear = vi.fn();
    const trigger = { isClearable: true, icon: ChevronDown, class: 'w-40', onClear };
    const { button, wrapper } = await mountTrigger({ trigger });
    const clear = wrapper.get<HTMLButtonElement>('button[aria-label="Clear selection"]');
    expect(button.element.contains(clear.element)).toBe(false);
    expect(button.element.parentElement?.classList.contains('w-40')).toBe(true);
    await clear.trigger('click');
    expect(onClear).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(button.element);
    expect(button.attributes('aria-expanded')).toBe('false');
  });

  it.each([
    ['nothing to empty', { trigger: { isClearable: true, isEmpty: true } }],
    ['a read-only picker', { trigger: { isClearable: true }, control: { isReadOnly: true } }],
    ['a disabled picker', { trigger: { isClearable: true }, control: { isDisabled: true } }],
  ])('shows no clear button with %s', async (_name, setup) => {
    const { wrapper } = await mountTrigger(setup);
    expect(wrapper.findAll('button')).toHaveLength(1);
  });
});
