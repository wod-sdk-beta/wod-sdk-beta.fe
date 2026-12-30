import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { h, ref, type Component } from 'vue';
import {
  ChatComposerInput,
  ControlGroupField,
  DatePicker,
  Field,
  LabeledField,
  TextInput,
  TypedConfirmField,
} from '@src/presentation/forms';
import { settle } from '../../../support/Async';

/* The blocks that draw a label around a control: what reaches their root and what names it. */

const chrome: ReadonlyArray<readonly [name: string, component: Component, props: Record<string, unknown>]> = [
  ['Field', Field, { label: 'Slug' }],
  ['LabeledField', LabeledField, { label: 'Slug' }],
  ['ControlGroupField', ControlGroupField, { label: 'Slug', orientation: 'vertical' }],
];

describe('field chrome', () => {
  it.each(chrome)('%s takes an attribute first given after mount', async (_name, component, props) => {
    const wrapper = mount(component, { props });

    await wrapper.setProps({ title: 'Later' } as never);

    expect(wrapper.get('[title=Later]').element).toBe((wrapper.vm as unknown as { el: HTMLElement }).el);
  });

  it.each(chrome)('%s lets the caller class win over its own layout', (_name, component, props) => {
    const wrapper = mount(component, { props, attrs: { class: 'flex-row' } });
    const root = (wrapper.vm as unknown as { el: HTMLElement }).el;

    expect([...root.classList]).toContain('flex-row');
    expect([...root.classList]).not.toContain('flex-col');
  });
});

describe('a slot that arrives after mount', () => {
  /** Mounts a component whose named slot comes and goes with `isFilled`. */
  function mountLate(component: Component, slot: string, props: Record<string, unknown>, content?: () => unknown) {
    const isFilled = ref(false);
    const wrapper = mount(
      {
        render: () =>
          h(component, props, {
            ...(content && { default: content }),
            ...(isFilled.value && { [slot]: () => h('i', { 'data-late': '' }, 'Late') }),
          }),
      },
      { attachTo: document.body },
    );
    const show = async (next: boolean): Promise<void> => {
      isFilled.value = next;
      await settle();
    };
    return { wrapper, show };
  }

  /** The texts of the elements an id list of the control points at. */
  const textsOf = (control: Element, attribute: string): Array<string | undefined> =>
    (control.getAttribute(attribute) ?? '')
      .split(' ')
      .filter(Boolean)
      .map((id) => document.getElementById(id)?.textContent?.trim());

  it('Field names its control by a late label and drops the name with it', async () => {
    const { wrapper, show } = mountLate(Field, 'label', {}, () => h(DatePicker));
    const trigger = wrapper.get('button').element;
    expect(trigger.hasAttribute('aria-labelledby')).toBe(false);

    await show(true);
    expect(textsOf(trigger, 'aria-labelledby')).toEqual(['Late', 'Pick a date']);
    await show(false);
    expect(trigger.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('Field describes its control by a late helper', async () => {
    const { wrapper, show } = mountLate(Field, 'helper', { label: 'Slug' }, () => h(TextInput));

    await show(true);
    expect(textsOf(wrapper.get('input').element, 'aria-describedby')).toEqual(['Late']);
  });

  it('Field marks its control invalid by a late error, which replaces the helper', async () => {
    const { wrapper, show } = mountLate(Field, 'error', { label: 'Slug', helper: 'Short' }, () => h(TextInput));
    const input = wrapper.get('input').element;
    await settle();
    expect(textsOf(input, 'aria-describedby')).toEqual(['Short']);

    await show(true);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(textsOf(input, 'aria-describedby')).toEqual(['Late']);
    await show(false);
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(textsOf(input, 'aria-describedby')).toEqual(['Short']);
  });

  it.each([
    ['LabeledField', 'trailing', LabeledField, { label: 'Slug' }],
    ['TypedConfirmField', 'helper', TypedConfirmField, { expected: 'acme' }],
    ['ChatComposerInput', 'leading', ChatComposerInput, {}],
    ['ChatComposerInput', 'trailing', ChatComposerInput, {}],
    ['ChatComposerInput', 'sendButton', ChatComposerInput, {}],
  ] as const)('%s shows its late %s slot, and hides it again', async (_name, slot, component, props) => {
    const { wrapper, show } = mountLate(component, slot, props);

    await show(true);
    expect(wrapper.find('[data-late]').exists()).toBe(true);
    await show(false);
    expect(wrapper.find('[data-late]').exists()).toBe(false);
  });
});

describe('ControlGroupField', () => {
  const nameOf = (root: Element): string | null | undefined => {
    const id = root.getAttribute('aria-labelledby');
    return id ? document.getElementById(id)?.textContent?.trim() : root.getAttribute('aria-label');
  };
  const mountGroup = (attrs: Record<string, unknown>, slots: Record<string, () => unknown> = {}) =>
    mount(ControlGroupField, { props: { label: 'Theme' }, attrs, slots, attachTo: document.body }).element as Element;

  it('names its controls as a group by its label', () => {
    const root = mountGroup({}, { default: () => h('button', 'Dark') });

    expect(root.getAttribute('role')).toBe('group');
    expect(nameOf(root)).toBe('Theme');
  });

  it('names its controls by the label slot', () => {
    expect(nameOf(mountGroup({}, { label: () => h('b', 'Rich theme') }))).toBe('Rich theme');
  });

  it('keeps the name and role a caller sets', () => {
    const named = mountGroup({ 'aria-label': 'Colors', role: 'radiogroup' });

    expect([named.getAttribute('role'), nameOf(named)]).toEqual(['radiogroup', 'Colors']);
  });

  it('keeps its own name and role for the ones a caller leaves undefined', () => {
    const undecided = mountGroup({ 'aria-labelledby': undefined, role: undefined });
    expect([undecided.getAttribute('role'), nameOf(undecided)]).toEqual(['group', 'Theme']);
  });

  it('holds the label at the given width beside the controls', () => {
    const wrapper = mount(ControlGroupField, { props: { label: 'Theme', labelWidth: '6rem' } });

    expect(wrapper.get('span').attributes('style')).toContain('6rem');
  });
});
