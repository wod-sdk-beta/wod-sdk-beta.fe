import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import type { Component } from 'vue';
import { EmailInput, TelInput, UrlInput } from '@src/presentation/forms';

/*
 * EmailInput, UrlInput and TelInput are `TextInput` with an input type and its keyboard hints. Each pins what it
 * renders by default, lets the caller's attribute win, and reports an edit from its own component.
 */

interface Case {
  readonly name: string;
  readonly component: Component;
  readonly type: string;
  readonly inputmode: string;
  readonly autocomplete: string;
  /** `'false'` when the control switches spell checking off, `null` when it leaves the attribute out. */
  readonly spellcheck: 'false' | null;
  readonly typed: string;
}

const cases: ReadonlyArray<Case> = [
  {
    name: 'EmailInput',
    component: EmailInput,
    type: 'email',
    inputmode: 'email',
    autocomplete: 'email',
    spellcheck: 'false',
    typed: 'ada@example.com',
  },
  {
    name: 'UrlInput',
    component: UrlInput,
    type: 'url',
    inputmode: 'url',
    autocomplete: 'url',
    spellcheck: 'false',
    typed: 'https://example.com',
  },
  {
    name: 'TelInput',
    component: TelInput,
    type: 'tel',
    inputmode: 'tel',
    autocomplete: 'tel',
    spellcheck: null,
    typed: '+1 555 0100',
  },
];

const wrappers: VueWrapper[] = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
});

function render(component: Component, props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) {
  const wrapper = mount(component, { props: { ...props, ...attrs }, attachTo: document.body });
  wrappers.push(wrapper);
  return wrapper;
}

async function type(wrapper: VueWrapper, text: string): Promise<void> {
  const input = wrapper.get<HTMLInputElement>('input');
  input.element.value = text;
  await input.trigger('input');
}

describe.each(cases)('$name', (entry) => {
  it('renders its input type, keyboard hint, autocomplete and spellcheck defaults', () => {
    const input = render(entry.component).get('input').element;

    expect(input.getAttribute('type')).toBe(entry.type);
    expect(input.getAttribute('inputmode')).toBe(entry.inputmode);
    expect(input.getAttribute('autocomplete')).toBe(entry.autocomplete);
    expect(input.getAttribute('spellcheck')).toBe(entry.spellcheck);
  });

  it("lets the caller's attributes win over those defaults", () => {
    const input = render(entry.component, {}, { autocomplete: 'off', inputmode: 'text', spellcheck: true }).get(
      'input',
    ).element;

    expect(input.getAttribute('autocomplete')).toBe('off');
    expect(input.getAttribute('inputmode')).toBe('text');
    expect(input.getAttribute('spellcheck')).toBe('true');
    expect(input.getAttribute('type')).toBe(entry.type);
  });

  it('emits update:modelValue from the component itself, once per edit, and a v-model listener hears it once', async () => {
    const listener = vi.fn();
    const wrapper = render(entry.component, {}, { 'onUpdate:modelValue': listener });

    await type(wrapper, entry.typed);

    expect(wrapper.emitted('update:modelValue')).toEqual([[entry.typed]]);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(entry.typed);
  });

  it('shows the typed text of a controlled value and reports each edit', async () => {
    const wrapper = render(entry.component, { modelValue: 'start' });
    expect(wrapper.get<HTMLInputElement>('input').element.value).toBe('start');

    await type(wrapper, entry.typed);
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([entry.typed]);
  });

  it('carries the skeleton state of TextInput: inert and marked while loading', () => {
    const input = render(entry.component, { isSkeleton: true }).get('input').element;

    expect(input.hasAttribute('data-skeleton')).toBe(true);
    expect(input.hasAttribute('inert')).toBe(true);
  });
});
