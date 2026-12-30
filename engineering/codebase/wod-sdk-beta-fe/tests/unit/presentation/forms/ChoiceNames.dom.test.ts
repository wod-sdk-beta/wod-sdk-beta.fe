import { describe, expect, it } from 'vitest';
import { h, nextTick, ref, type Component } from 'vue';
import { mount } from '@vue/test-utils';
import axe from 'axe-core';
import { CheckboxGroup } from '@src/presentation/forms/checkboxGroup';
import { CheckboxField } from '@src/presentation/forms/checkboxField';
import { ChoiceCard } from '@src/presentation/forms/choiceCard';
import { OptionTileGroupField } from '@src/presentation/forms/optionTileGroupField';
import { OptionTilePicker } from '@src/presentation/forms/optionTilePicker';
import { Field } from '@src/presentation/forms/field';
import { RadioField } from '@src/presentation/forms/radioField';
import { RadioGroup } from '@src/presentation/forms/radioGroup';
import { RadioInput } from '@src/presentation/forms/radioInput';
import { SwitchField } from '@src/presentation/forms/switchField';
import { ToggleInput } from '@src/presentation/forms/toggleInput';

/* The F5 P11 audit (FE3-11): a choice control is named by its label alone and described by its description. The
   wrapping `<label>` stays the click target, so the control's own `aria-labelledby` points at the label text and its
   `aria-describedby` at the description. */

const Cases: ReadonlyArray<readonly [string, Component]> = [
  ['CheckboxField', CheckboxField as Component],
  ['RadioField', RadioField as Component],
  ['SwitchField', SwitchField as Component],
  ['ChoiceCard', ChoiceCard as Component],
];

function render(component: Component, props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) {
  return mount(component, {
    props: { label: 'Email me', description: 'A weekly digest', value: 'digest', ...props },
    attrs,
    attachTo: document.body,
  });
}

/** The text of every element a space-separated id list points at. */
function textOf(ids: string | null): Array<string> {
  return (ids ?? '')
    .split(/\s+/u)
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent?.trim() ?? `<missing ${id}>`);
}

/** The accessible name axe computes for an element: the real name algorithm, not a hand read of the ids. */
function computedName(element: Element): string {
  const tools = axe as unknown as {
    utils: { getFlattenedTree: (root: Element) => unknown; getNodeFromTree: (node: Element) => unknown };
    commons: { text: { accessibleTextVirtual: (node: unknown) => string } };
  };
  tools.utils.getFlattenedTree(document.documentElement);
  return tools.commons.text.accessibleTextVirtual(tools.utils.getNodeFromTree(element));
}

describe.each(Cases)('%s names and descriptions', (_name, component) => {
  it('the computed accessible name is the label alone', () => {
    const input = render(component).get('input').element;
    expect(computedName(input)).toBe('Email me');
  });

  it('the description is described, not named', () => {
    const input = render(component).get('input').element;
    const named = textOf(input.getAttribute('aria-labelledby'));
    const described = textOf(input.getAttribute('aria-describedby'));
    // The name is what `aria-labelledby` points at; no description id is among those targets.
    expect(named).toEqual(['Email me']);
    expect(input.getAttribute('aria-labelledby')?.split(/\s+/u)).not.toEqual(
      expect.arrayContaining(input.getAttribute('aria-describedby')?.split(/\s+/u) ?? []),
    );
    expect(described).toContain('A weekly digest');
    expect(described).not.toContain('Email me');
  });

  it('the description id joins the caller aria-describedby', () => {
    const input = render(component, {}, { 'aria-describedby': 'caller-hint' }).get('input').element;
    const tokens = (input.getAttribute('aria-describedby') ?? '').split(/\s+/u);
    expect(tokens).toContain('caller-hint');
    expect(textOf(input.getAttribute('aria-describedby'))).toContain('A weekly digest');
  });

  it('leaves the name to the label when there is no description', () => {
    const input = render(component, { description: undefined }).get('input').element;
    expect(input.getAttribute('aria-labelledby')).toBeNull();
    expect(input.getAttribute('aria-describedby')).toBeNull();
  });

  it('a caller aria-label wins over the label text', () => {
    const input = render(component, {}, { 'aria-label': 'Digest' }).get('input').element;
    expect(input.getAttribute('aria-label')).toBe('Digest');
    expect(input.getAttribute('aria-labelledby')).toBeNull();
  });

  it('the name of a read-only control leaves out its read-only hint', () => {
    const input = render(component, { description: undefined, isReadOnly: true }).get('input').element;
    expect(computedName(input)).toBe('Email me');
  });

  it('takes a label and a description that arrive after the mount', async () => {
    const isLate = ref(false);
    const host = mount(
      {
        render: () =>
          h(component, { value: 'digest' }, isLate.value ? { label: () => 'Late', description: () => 'Later' } : {}),
      },
      { attachTo: document.body },
    );
    isLate.value = true;
    await nextTick();
    const input = host.get('input').element;
    expect(textOf(input.getAttribute('aria-labelledby'))).toEqual(['Late']);
    expect(textOf(input.getAttribute('aria-describedby'))).toEqual(['Later']);
  });

  // Guard: the label stays the click target, so the description keeps toggling the control.
  it('clicking the description still toggles the control', async () => {
    const wrapper = render(component);
    const input = wrapper.get('input').element;
    const before = input.checked;
    const description = wrapper
      .findAll('span, div')
      .find((node) => node.text() === 'A weekly digest' && node.element.children.length === 0);
    await description!.trigger('click');
    expect(input.checked).toBe(!before);
  });
});

it.each(Cases)('%s with an id of its own inside a Field is still named by its own label', (_name, component) => {
  const host = mount(
    { render: () => h(Field, { label: 'News' }, () => h(component, { id: 'own', label: 'Email me' })) },
    { attachTo: document.body },
  );
  expect(computedName(host.get('input').element)).toBe('Email me');
});

it('a read-only RadioInput in a plain label is named by the label text alone', () => {
  const host = mount(
    { render: () => h('label', [h(RadioInput, { isReadOnly: true }), 'Small']) },
    { attachTo: document.body },
  );
  const input = host.get('input').element;
  expect(computedName(input)).toBe('Small');
  expect(textOf(input.getAttribute('aria-describedby'))).toEqual(['Read only']);
});

it('ChoiceCard draws an icon that arrives after the mount', async () => {
  const isLate = ref(false);
  const host = mount({
    render: () => h(ChoiceCard, { label: 'Pro' }, isLate.value ? { icon: () => h('i', { 'data-icon': '' }) } : {}),
  });
  isLate.value = true;
  await nextTick();
  expect(host.find('[data-icon]').exists()).toBe(true);
});

it.each([
  ['CheckboxGroup', CheckboxGroup as Component],
  ['RadioGroup', RadioGroup as Component],
])('%s draws a legend that arrives after the mount', async (_name, group) => {
  const isLate = ref(false);
  const host = mount({
    render: () => h(group, null, { default: () => 'items', ...(isLate.value ? { label: () => 'Late' } : {}) }),
  });
  isLate.value = true;
  await nextTick();
  expect(host.get('legend').text()).toBe('Late');
});

describe('an icon-only toggle with a tooltip', () => {
  const Glyph = () => 'A';

  it.each<[string, () => ReturnType<typeof h>]>([
    ['ToggleInput', () => h(ToggleInput as Component, { 'aria-label': 'Wide', title: 'Wide' }, Glyph)],
    ['OptionTilePicker', () => h(OptionTilePicker, { label: 'Wide', isSelected: false }, Glyph)],
  ])('%s is named once, by the tooltip alone', (_name, toggle) => {
    const button = mount({ render: toggle }, { attachTo: document.body }).get('button').element;
    expect(computedName(button)).toBe('Wide');
    expect(button.title).toBe('Wide');
    // A title beside an equal `aria-label` becomes the description, which repeats the name.
    expect(button.getAttribute('aria-label')).toBeNull();
  });

  it('keeps its own name beside a tooltip that says more', () => {
    const button = mount(ToggleInput as Component, {
      attrs: { 'aria-label': 'Bold', title: 'Bold (Ctrl+B)' },
      slots: { default: Glyph },
      attachTo: document.body,
    }).get('button').element;
    expect(computedName(button)).toBe('Bold');
    expect(button.title).toBe('Bold (Ctrl+B)');
  });
});

it('OptionTileGroupField tells a reader the error of its Field', async () => {
  const host = mount(
    {
      render: () =>
        h(Field, { label: 'Shape', error: 'Pick a shape' }, () =>
          h(OptionTileGroupField, { label: 'Shape' }, () => h(OptionTilePicker, { label: 'Wide', isSelected: false })),
        ),
    },
    { attachTo: document.body },
  );
  await nextTick();
  const group = host.get('fieldset');
  expect(textOf(group.attributes('aria-describedby') ?? null)).toContain('Pick a shape');
  expect(group.attributes('data-invalid')).toBeDefined();
});
