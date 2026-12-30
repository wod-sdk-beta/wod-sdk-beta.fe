import { describe, expect, it, vi } from 'vitest';
import { h, shallowRef, type Component, type VNode } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { Temporal } from 'temporal-polyfill';
import { ExactNumber } from '@src/foundation/numbers';
import {
  ChatComposerInput,
  DurationInput,
  EditableInput,
  EditableInputCancel,
  EditableInputInput,
  EditableInputPreview,
  EditableInputSubmit,
  ExactNumberInput,
  Field,
  MentionInput,
  NumberInput,
  PhoneInput,
  PinInput,
  TagsInput,
  TextInput,
  TypedConfirmField,
} from '@src/presentation/forms';
import { settle } from '../../../support/Async';

/* What typing, the keyboard and focus do in the text controls. */

async function render(node: () => VNode): Promise<VueWrapper> {
  const wrapper = mount({ render: node }, { attachTo: document.body });
  await settle();
  return wrapper;
}

/** Mounts a control whose owner keeps what it is told, the way `v-model` does. */
async function renderBound<T>(component: Component, initial: T, props: Record<string, unknown> = {}) {
  const model = shallowRef(initial);
  const changes: Array<T> = [];
  const wrapper = await render(() =>
    h(component, {
      ...props,
      modelValue: model.value,
      'onUpdate:modelValue': (next: T) => {
        changes.push(next);
        model.value = next;
      },
    }),
  );
  return { wrapper, changes };
}

/** Puts text in a field the way the browser does, with the caret behind it, and waits for the render. */
async function type(element: HTMLInputElement | HTMLTextAreaElement, text: string): Promise<void> {
  element.value = text;
  element.dispatchEvent(new Event('input', { bubbles: true }));
  await settle();
}

/** Presses a key on an element; returns the event for its `defaultPrevented`. */
async function press(element: Element, key: string, init: KeyboardEventInit = {}): Promise<KeyboardEvent> {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  element.dispatchEvent(event);
  await settle();
  return event;
}

const inputOf = (wrapper: VueWrapper, selector = 'input'): HTMLInputElement =>
  wrapper.get<HTMLInputElement>(selector).element;

describe('NumberInput keeps the text being typed', () => {
  it.each([
    ['-0', null, 0],
    ['1.0', 1.5, 1],
    ['2.50', null, 2.5],
  ])('shows "%s", not the number it reads as so far', async (typed, initial, value) => {
    const { wrapper, changes } = await renderBound<number | null>(NumberInput, initial);
    const input = inputOf(wrapper);

    await type(input, typed);

    expect(changes.at(-1)! + 0).toBe(value);
    expect(input.value).toBe(typed);
  });

  it('shows a number set from outside in its own spelling', async () => {
    const wrapper = mount(NumberInput, { props: { modelValue: 1.5 } });
    await type(inputOf(wrapper), '2.0');
    await wrapper.setProps({ modelValue: 2 });
    expect(inputOf(wrapper).value).toBe('2.0');

    await wrapper.setProps({ modelValue: 7 });
    expect(inputOf(wrapper).value).toBe('7');
    await wrapper.setProps({ modelValue: null });
    expect(inputOf(wrapper).value).toBe('');
  });

  it('reports no change when a stepper has nowhere left to go', async () => {
    const onChange = vi.fn();
    const { wrapper, changes } = await renderBound<number | null>(NumberInput, 9, { max: 10, onChange });
    const up = wrapper.get('button[aria-label=Increment]');

    await up.trigger('click');
    await up.trigger('click');

    expect(changes).toEqual([10]);
    expect(onChange).toHaveBeenCalledOnce();
  });
});

describe('ExactNumberInput and Escape', () => {
  it('lets Escape through without a draft, so a dialog around it can close', async () => {
    const parsed = ExactNumber.parse('5');
    const wrapper = await render(() => h(ExactNumberInput, { defaultValue: parsed.ok ? parsed.value : null }));
    const input = inputOf(wrapper);

    expect((await press(input, 'Escape')).defaultPrevented).toBe(false);
    await type(input, '6');
    expect((await press(input, 'Escape')).defaultPrevented).toBe(true);
    expect(input.value).toBe('5');
  });
});

describe('TagsInput', () => {
  const tags = (wrapper: VueWrapper): Array<string> =>
    wrapper.findAll('[role=group] > span').map((tag) => tag.text().trim());

  it('commits no tag past `maxTags`', async () => {
    const wrapper = await render(() => h(TagsInput, { maxTags: 2, defaultValue: ['a'] }));
    for (const draft of ['b', 'c']) {
      await wrapper.get('input').setValue(draft);
      await wrapper.get('input').trigger('keydown', { key: 'Enter' });
    }

    expect(tags(wrapper)).toEqual(['a', 'b']);
  });

  it('commits no draft on blur while it is locked', async () => {
    const wrapper = await render(() => h(TagsInput, { isReadOnly: true, inputValue: 'draft', defaultValue: ['a'] }));

    await wrapper.get('input').trigger('blur');

    expect(tags(wrapper)).toEqual(['a']);
  });

  it('commits at a delimiter that arrives as text, which a phone keyboard sends no key for', async () => {
    const wrapper = await render(() => h(TagsInput));

    await type(inputOf(wrapper), 'first,');

    expect(tags(wrapper)).toEqual(['first']);
    expect(inputOf(wrapper).value).toBe('');
  });

  it('drops the delimiter after a tag it refuses, and keeps the text', async () => {
    const wrapper = await render(() => h(TagsInput, { defaultValue: ['first'] }));

    await type(inputOf(wrapper), 'first,');

    expect(tags(wrapper)).toEqual(['first']);
    expect(inputOf(wrapper).value).toBe('first');
  });

  it('hands the focus of a close button to the next tag, then to the draft field', async () => {
    const wrapper = await render(() => h(TagsInput, { defaultValue: ['a', 'b'] }));
    const close = (tag: string) => wrapper.get<HTMLButtonElement>(`button[aria-label="Remove ${tag}"]`);
    close('a').element.focus();

    await close('a').trigger('click');
    await settle();
    expect(document.activeElement).toBe(close('b').element);
    await close('b').trigger('click');
    await settle();

    expect(tags(wrapper)).toEqual([]);
    expect(document.activeElement).toBe(inputOf(wrapper));
  });

  it('takes no focus for a close button that had none, as under a finger', async () => {
    const wrapper = await render(() => h(TagsInput, { defaultValue: ['a'] }));

    await wrapper.get('button').trigger('click');
    await settle();

    expect(document.activeElement).toBe(document.body);
  });
});

describe('PinInput', () => {
  const cells = (wrapper: VueWrapper): Array<HTMLInputElement> =>
    wrapper.findAll<HTMLInputElement>('input[autocomplete=one-time-code]').map((cell) => cell.element);
  const texts = (wrapper: VueWrapper): Array<string> => cells(wrapper).map((cell) => cell.value);

  it('leaves the other cells in place when a middle one is emptied under v-model', async () => {
    const { wrapper, changes } = await renderBound(PinInput, '1234', { length: 4 });

    await type(cells(wrapper)[1]!, '');

    expect(changes).toEqual(['134']);
    expect(texts(wrapper)).toEqual(['1', '', '3', '4']);
    await type(cells(wrapper)[1]!, '9');
    expect(changes.at(-1)).toBe('1934');
  });

  it('spreads a value set from outside over the cells again', async () => {
    const wrapper = mount(PinInput, { props: { length: 4, modelValue: '1234' } });
    await type(cells(wrapper)[1]!, '');
    await wrapper.setProps({ modelValue: '56' });
    expect(texts(wrapper)).toEqual(['5', '6', '', '']);
  });

  it('reports no change for a code that stays as it is', async () => {
    const { wrapper, changes } = await renderBound(PinInput, '12', { length: 4 });

    await type(cells(wrapper)[0]!, '1');

    expect(changes).toEqual([]);
  });

  it.each([
    ['ltr', 'ArrowRight', 'ArrowLeft'],
    ['rtl', 'ArrowLeft', 'ArrowRight'],
  ])('walks the cells in reading order in %s', async (direction, next, previous) => {
    const wrapper = await render(() => h(PinInput, { length: 3, style: `direction: ${direction}` }));
    cells(wrapper)[0]!.focus();

    await press(document.activeElement!, next);
    expect(document.activeElement).toBe(cells(wrapper)[1]);
    await press(document.activeElement!, previous);
    expect(document.activeElement).toBe(cells(wrapper)[0]);
  });

  it('is a group named by its Field, since each cell is named by its place', async () => {
    const wrapper = await render(() => h(Field, { label: 'Code' }, () => h(PinInput)));

    const group = wrapper.get('[role=group]');
    expect(group.attributes('aria-labelledby')).toBe(wrapper.get('label').attributes('id'));
    expect(group.element.contains(cells(wrapper)[0]!)).toBe(true);
  });

  it('takes an id, a name and an invalid state of its own', async () => {
    const wrapper = await render(() =>
      h('form', [h(PinInput, { id: 'code', name: 'code', isInvalid: true, defaultValue: '123456' })]),
    );

    expect(cells(wrapper)[0]!.id).toBe('code');
    expect(cells(wrapper).every((cell) => cell.getAttribute('aria-invalid') === 'true')).toBe(true);
    expect(new FormData(wrapper.get('form').element as HTMLFormElement).get('code')).toBe('123456');
  });
});

describe('PhoneInput', () => {
  it('returns to its default country on a form reset', async () => {
    const wrapper = await render(() => h('form', [h(PhoneInput, { defaultCountry: 'UZ' })]));
    const country = (): string => wrapper.get<HTMLSelectElement>('select').element.value;
    await wrapper.get('select').setValue('KZ');
    expect(country()).toBe('KZ');

    wrapper.get<HTMLFormElement>('form').element.reset();
    await settle();

    expect(country()).toBe('UZ');
  });

  it('puts its own id on the number field', async () => {
    const wrapper = await render(() => h(PhoneInput, { id: 'mobile' }));
    expect(inputOf(wrapper, 'input[type=tel]').id).toBe('mobile');
  });
});

describe('a required control says so', () => {
  it.each([
    ['PhoneInput', PhoneInput, {}, 'input[type=tel]'],
    ['TagsInput', TagsInput, {}, 'input'],
    ['DurationInput', DurationInput, {}, 'input'],
    ['MentionInput', MentionInput, { options: [] }, 'textarea'],
  ])('%s, through its own isRequired and its Field', async (_name, component, props, target) => {
    const own = await render(() => h(component as Component, { ...props, isRequired: true }));
    const inField = await render(() =>
      h(Field, { label: 'Name', isRequired: true }, () => h(component as Component, props)),
    );

    for (const wrapper of [own, inField]) {
      const element = wrapper.get(target).element;
      expect(element.hasAttribute('required') || element.getAttribute('aria-required') === 'true').toBe(true);
    }
  });
});

describe('MentionInput', () => {
  it('scrolls the highlighted suggestion into view, which the active descendant alone does not', async () => {
    const seen: Array<string> = [];
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
      seen.push(this.textContent!.trim());
    });
    const options = ['Ada', 'Alan', 'Anna'].map((label) => ({ value: label, label }));
    const wrapper = await render(() => h(MentionInput, { options }));
    const area = wrapper.get<HTMLTextAreaElement>('textarea').element;
    await type(area, '@a');

    await press(area, 'ArrowUp');

    expect(seen.at(-1)).toBe('Anna');
  });
});

describe('EditableInput', () => {
  const parts = () => [h(EditableInputPreview), h(EditableInputInput), h(EditableInputSubmit), h(EditableInputCancel)];
  const editor = (props: Record<string, unknown> = {}) => h(EditableInput, { defaultValue: 'Draft', ...props }, parts);
  const field = (wrapper: VueWrapper): HTMLInputElement => inputOf(wrapper, 'input:not([type=hidden])');

  it('names its input by the label of its Field', async () => {
    const wrapper = await render(() => h(Field, { label: 'Title' }, () => editor({ defaultEditing: true })));
    expect(field(wrapper).getAttribute('aria-labelledby')).toBe(wrapper.get('label').attributes('id'));
  });

  it('names its input by the name of the root, unless the input has its own', async () => {
    const root = await render(() => editor({ defaultEditing: true, 'aria-label': 'Title' }));
    expect(field(root).getAttribute('aria-label')).toBe('Title');
    expect(root.get('[role=group]').attributes('aria-label')).toBe('Title');

    const own = await render(() =>
      h(Field, { label: 'Title' }, () =>
        h(EditableInput, { defaultEditing: true }, () => h(EditableInputInput, { 'aria-label': 'New title' })),
      ),
    );
    expect(field(own).getAttribute('aria-label')).toBe('New title');
    expect(field(own).hasAttribute('aria-labelledby')).toBe(false);
  });

  it.each(['Enter', 'Escape'])('gives the focus back to the preview when %s ends the edit', async (key) => {
    const wrapper = await render(() => editor());
    await wrapper.get('[role=button]').trigger('keydown', { key: 'Enter' });
    await settle();

    await press(field(wrapper), key);

    expect(document.activeElement).toBe(wrapper.get('[role=button]').element);
  });

  it('leaves the focus with the element a blur moved it to', async () => {
    const wrapper = await render(() => h('div', [editor({ defaultEditing: true }), h('button', { id: 'after' })]));
    const after = wrapper.get<HTMLButtonElement>('#after').element;

    after.focus();
    await settle();

    expect(wrapper.find('[role=button]').exists()).toBe(true);
    expect(document.activeElement).toBe(after);
  });

  it('submits once when removing the focused input blurs it, whatever the owner keeps', async () => {
    const changes: Array<string> = [];
    const wrapper = await render(() =>
      editor({
        modelValue: 'Draft',
        defaultEditing: true,
        'onUpdate:modelValue': (next: string) => changes.push(next),
      }),
    );
    const input = field(wrapper);
    await type(input, 'Final');

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    input.dispatchEvent(new FocusEvent('blur'));
    await settle();

    expect(changes).toEqual(['Final']);
  });
});

describe('an Enter that confirms an IME conversion, which Safari sends after the composition', () => {
  /** What Safari reports for that Enter: no `isComposing`, and the IME's key code. */
  const confirm = { keyCode: 229 } as KeyboardEventInit;

  it('sends no chat message', async () => {
    const onSubmit = vi.fn();
    const wrapper = await render(() => h(ChatComposerInput, { defaultValue: 'かな', onSubmit }));

    await press(wrapper.get('textarea').element, 'Enter', confirm);
    expect(onSubmit).not.toHaveBeenCalled();
    await press(wrapper.get('textarea').element, 'Enter');
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('commits no tag', async () => {
    const onChange = vi.fn();
    const wrapper = await render(() => h(TagsInput, { inputValue: 'かな', 'onUpdate:modelValue': onChange }));

    await press(inputOf(wrapper), 'Enter', confirm);

    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps an inline edit open', async () => {
    const wrapper = await render(() => h(EditableInput, { defaultEditing: true }, () => h(EditableInputInput)));

    await press(inputOf(wrapper, 'input:not([type=hidden])'), 'Enter', confirm);

    expect(wrapper.find('input:not([type=hidden])').exists()).toBe(true);
  });
});

describe('the element a composite control exposes', () => {
  it.each([
    ['PhoneInput', PhoneInput, {}, 'input[type=tel]'],
    ['MentionInput', MentionInput, { options: [] }, 'textarea'],
    ['DurationInput', DurationInput, {}, '[role=group]'],
    ['EditableInput', EditableInput, {}, '[role=group]'],
  ] as const)('%s exposes the element its caller focuses or measures', async (_name, component, props, selector) => {
    const handle = shallowRef<{ readonly el: HTMLElement } | null>(null);
    const wrapper = await render(() => h(component as Component, { ...props, ref: handle }));

    expect(handle.value?.el).toBe(wrapper.get(selector).element);
  });
});

describe('DurationInput', () => {
  it('puts back text that a locked segment was given', async () => {
    const wrapper = await render(() =>
      h(DurationInput, { defaultValue: Temporal.Duration.from({ hours: 2 }), isReadOnly: true }),
    );
    const segment = wrapper.get<HTMLInputElement>('input[data-unit]').element;
    const before = segment.value;

    segment.value = '9';
    segment.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();

    expect(segment.value).toBe(before);
    expect(wrapper.findComponent(DurationInput).emitted('update:modelValue')).toBeUndefined();
  });
});

describe('ChatComposerInput', () => {
  it('keeps its own height while it is hidden, where it measures nothing', async () => {
    const wrapper = await render(() => h('div', { style: 'display: none' }, [h(ChatComposerInput)]));
    expect(wrapper.get<HTMLTextAreaElement>('textarea').element.style.height).toBe('auto');
  });
});

describe('TypedConfirmField', () => {
  it.each([
    ['its default text', { defaultValue: 'pr' }],
    ['the first text of an owner that names no default', { modelValue: 'pr' }],
    ['the default text an owner names beside its own', { modelValue: 'p', defaultValue: 'pr' }],
  ] as const)('returns to %s on a form reset', async (_what, props) => {
    const text = shallowRef<string | undefined>('modelValue' in props ? props.modelValue : undefined);
    const field = (): VNode =>
      h(TypedConfirmField, {
        ...props,
        expected: 'prod',
        modelValue: text.value,
        ...(text.value !== undefined && {
          'onUpdate:modelValue': (next: string) => {
            text.value = next;
          },
        }),
      });
    const wrapper = await render(() => h('form', [field()]));
    await type(inputOf(wrapper), 'other');

    wrapper.get<HTMLFormElement>('form').element.reset();
    await settle();

    expect(inputOf(wrapper).value).toBe('pr');
  });
});

describe('a control with an id of its own inside a Field', () => {
  it('is still named by the label, whose `for` points at the id of the field', async () => {
    const wrapper = await render(() => h(Field, { label: 'Email' }, () => h(TextInput, { id: 'own' })));
    expect(inputOf(wrapper).getAttribute('aria-labelledby')).toBe(wrapper.get('label').attributes('id'));
  });
});
