import { afterEach, describe, expect, it } from 'vitest';
import type { Component } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import axe from 'axe-core';
import { CheckboxField } from '@src/presentation/forms/checkboxField';
import { ChoiceCard } from '@src/presentation/forms/choiceCard';
import { RadioField } from '@src/presentation/forms/radioField';
import { SwitchField } from '@src/presentation/forms/switchField';

/* The F5 P11 audit (FE3-11): a choice control is named by its label alone and described by its description. The
   wrapping `<label>` stays the click target, so the control's own `aria-labelledby` points at the label text and its
   `aria-describedby` at the description. */

const wrappers: VueWrapper[] = [];

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
});

const Cases: ReadonlyArray<readonly [string, Component]> = [
  ['CheckboxField', CheckboxField as Component],
  ['RadioField', RadioField as Component],
  ['SwitchField', SwitchField as Component],
  ['ChoiceCard', ChoiceCard as Component],
];

function render(component: Component, props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) {
  const wrapper = mount(component, {
    props: { label: 'Email me', description: 'A weekly digest', value: 'digest', ...props },
    attrs,
    attachTo: document.body,
  });
  wrappers.push(wrapper);
  return wrapper;
}

/** The text of every element a space-separated id list points at. */
function textOf(ids: string | null): string[] {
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
