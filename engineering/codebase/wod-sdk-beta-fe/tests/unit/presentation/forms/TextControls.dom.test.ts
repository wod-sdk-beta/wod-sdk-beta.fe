import { describe, expect, it } from 'vitest';
import { h, nextTick, shallowRef, type Component, type VNode } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import {
  ChatComposerInput,
  CurrencyInput,
  DurationInput,
  EditableInput,
  EditableInputInput,
  EmailInput,
  ExactNumberInput,
  Field,
  MaskedInput,
  MentionInput,
  NumberInput,
  PasswordInput,
  PercentInput,
  PhoneInput,
  PinInput,
  SearchInput,
  SubmitTrigger,
  TagsInput,
  TelInput,
  TextAreaInput,
  TextInput,
  TypedConfirmField,
  UrlInput,
} from '@src/presentation/forms';
import { settle } from '../../../support/Async';

/* The text controls: one invalid prop, both locks, the form reset and submit, and the attributes each one relocates. */

async function render(node: () => VNode): Promise<VueWrapper> {
  const wrapper = mount({ render: node }, { attachTo: document.body });
  await settle();
  return wrapper;
}

/** Mounts a control inside a `Field`, whose helper and error register on mount. */
function inField(component: Component, field: Record<string, unknown>, props: Record<string, unknown> = {}) {
  return render(() => h(Field, { label: 'Name', ...field }, () => h(component, props)));
}

const controls: ReadonlyArray<readonly [string, Component, Record<string, unknown>, string]> = [
  ['TextInput', TextInput, {}, 'input'],
  ['EmailInput', EmailInput, {}, 'input'],
  ['TelInput', TelInput, {}, 'input'],
  ['UrlInput', UrlInput, {}, 'input'],
  ['SearchInput', SearchInput, {}, 'input'],
  ['PasswordInput', PasswordInput, {}, 'input'],
  ['TextAreaInput', TextAreaInput, {}, 'textarea'],
  ['NumberInput', NumberInput, {}, 'input'],
  ['PercentInput', PercentInput, {}, 'input'],
  ['CurrencyInput', CurrencyInput, {}, 'input'],
  ['ExactNumberInput', ExactNumberInput, {}, 'input'],
  ['MaskedInput', MaskedInput, { mask: '###' }, 'input'],
  ['TagsInput', TagsInput, {}, 'input'],
  ['PhoneInput', PhoneInput, {}, 'input[type=tel]'],
  ['MentionInput', MentionInput, { options: [] }, 'textarea'],
  ['DurationInput', DurationInput, {}, 'input'],
];

describe.each(controls)('%s takes isInvalid', (_name, component, props, target) => {
  it('marks itself invalid, and only then', async () => {
    const plain = await render(() => h(component, props));
    expect(plain.get(target).attributes('aria-invalid')).toBeUndefined();

    const invalid = await render(() => h(component, { ...props, isInvalid: true }));
    expect(invalid.get(target).attributes('aria-invalid')).toBe('true');
  });

  it('wins over the invalid state of its Field', async () => {
    const wrapper = await inField(component, { error: 'Wrong' }, { ...props, isInvalid: false });
    expect(wrapper.get(target).attributes('aria-invalid')).toBeUndefined();
  });
});

describe('PasswordInput toggle', () => {
  it('draws no reveal button while `showToggle` is off', async () => {
    const wrapper = await render(() => h(PasswordInput, { showToggle: false }));

    expect(wrapper.find('button').exists()).toBe(false);
    expect(wrapper.get('input').classes()).not.toContain('pe-10');
  });
});

describe('EditableInputInput takes isInvalid', () => {
  const editor =
    (props: Record<string, unknown> = {}) =>
    () =>
      h(EditableInput, { defaultEditing: true }, { default: () => h(EditableInputInput, props) });

  it('marks its input invalid', async () => {
    const wrapper = await render(editor({ isInvalid: true }));
    expect(wrapper.get('input').attributes('aria-invalid')).toBe('true');
  });

  it('takes the invalid state of the Field its root sits in', async () => {
    const wrapper = await render(() => h(Field, { label: 'Name', error: 'Wrong' }, editor()));
    expect(wrapper.get('input').attributes('aria-invalid')).toBe('true');
  });
});

describe('SearchInput keeps a read-only query (F-06)', () => {
  it.each([
    ['its own isReadOnly', {}, { isReadOnly: true }],
    ['a read-only Field', { isReadOnly: true }, {}],
  ])('offers no clear button through %s', async (_name, field, props) => {
    const wrapper = await inField(SearchInput, field, { ...props, defaultValue: 'abc' });

    expect(wrapper.find('button').exists()).toBe(false);
    expect(wrapper.get('input').element.value).toBe('abc');
  });
});

describe('ChatComposerInput follows the locks of its Field (F-03)', () => {
  const area = (wrapper: VueWrapper) => wrapper.get<HTMLTextAreaElement>('textarea').element;
  const send = (wrapper: VueWrapper) => wrapper.get<HTMLButtonElement>('button[type=submit]').element;

  async function mountLocked(field: Record<string, unknown>, props: Record<string, unknown> = {}) {
    const events: Array<string> = [];
    const wrapper = await inField(ChatComposerInput, field, {
      defaultValue: 'hello',
      onSubmit: (text: unknown) => {
        if (typeof text === 'string') events.push(text);
      },
      ...props,
    });
    return { wrapper, events };
  }

  async function pressEnter(wrapper: VueWrapper): Promise<void> {
    await wrapper.get('textarea').trigger('keydown', { key: 'Enter' });
  }

  it('is disabled, with its send button, inside a disabled Field and sends nothing', async () => {
    const { wrapper, events } = await mountLocked({ isDisabled: true });

    expect(area(wrapper).disabled).toBe(true);
    expect(send(wrapper).disabled).toBe(true);
    await pressEnter(wrapper);
    await wrapper.get('form').trigger('submit');
    expect(events).toEqual([]);
  });

  it.each([
    ['a read-only Field', { isReadOnly: true }, {}],
    ['its own isReadOnly', {}, { isReadOnly: true }],
  ])('keeps the text and sends nothing through %s', async (_name, field, props) => {
    const { wrapper, events } = await mountLocked(field, props);

    expect(area(wrapper).readOnly).toBe(true);
    expect(send(wrapper).disabled).toBe(true);
    await pressEnter(wrapper);
    await wrapper.get('form').trigger('submit');
    area(wrapper).value = 'changed';
    await wrapper.get('textarea').trigger('input');
    expect(events).toEqual([]);
    expect(area(wrapper).value).toBe('hello');
  });

  it('keeps its own isDisabled false over a disabled Field', async () => {
    const { wrapper, events } = await mountLocked({ isDisabled: true }, { isDisabled: false });

    await pressEnter(wrapper);
    expect(events).toEqual(['hello']);
  });
});

describe('ChatComposerInput send button and submit keys', () => {
  it('hides the send button with showSendButton false', async () => {
    const wrapper = await render(() => h(ChatComposerInput, { showSendButton: false }));
    expect(wrapper.find('button').exists()).toBe(false);
  });

  it('sends on Mod+Enter only with the camelCase trigger', async () => {
    expect(SubmitTrigger.ModEnter).toBe('modEnter');
    const events: Array<string> = [];
    const wrapper = await render(() =>
      h(ChatComposerInput, {
        defaultValue: 'hello',
        submitOn: SubmitTrigger.ModEnter,
        onSubmit: (text: unknown) => {
          if (typeof text === 'string') events.push(text);
        },
      }),
    );

    await wrapper.get('textarea').trigger('keydown', { key: 'Enter' });
    expect(events).toEqual([]);
    await wrapper.get('textarea').trigger('keydown', { key: 'Enter', metaKey: true });
    expect(events).toEqual(['hello']);
  });
});

describe('MentionInput and its form (F-09)', () => {
  it('returns the model and the text box to the seed on a form reset', async () => {
    const changes: Array<string> = [];
    const wrapper = await render(() =>
      h('form', [
        h(MentionInput, {
          options: [],
          name: 'note',
          defaultValue: 'seed',
          'onUpdate:modelValue': (next: string) => {
            changes.push(next);
          },
        }),
      ]),
    );
    const area = wrapper.get<HTMLTextAreaElement>('textarea').element;
    area.value = 'edited';
    await wrapper.get('textarea').trigger('input');

    (wrapper.get('form').element as HTMLFormElement).reset();
    await settle();

    expect(area.value).toBe('seed');
    expect(changes).toEqual(['edited', 'seed']);
  });
});

describe('MentionInput suggestions', () => {
  async function type(wrapper: VueWrapper, text: string): Promise<void> {
    const area = wrapper.get<HTMLTextAreaElement>('textarea').element;
    area.value = text;
    area.setSelectionRange(text.length, text.length);
    area.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
  }

  const listed = (): Array<string> =>
    [...document.querySelectorAll('[role=option] .truncate')].map((node) => node.textContent!.trim());

  it('matches a label with accents typed without them', async () => {
    const wrapper = await render(() =>
      h(MentionInput, { options: [{ value: 'e', label: 'Élodie Durand' }], 'aria-label': 'Note' }),
    );

    await type(wrapper, '@elo');

    expect(listed()).toEqual(['Élodie Durand']);
  });

  it('floats at the popover layer, so it paints over a modal (G-01)', async () => {
    const wrapper = await render(() =>
      h(MentionInput, { options: [{ value: 'a', label: 'Ada' }], 'aria-label': 'Note' }),
    );

    await type(wrapper, '@a');

    expect(document.querySelector('[role=listbox]')!.closest('.z-popover')).not.toBeNull();
    expect(document.querySelector('.z-dropdown')).toBeNull();
  });
});

describe('TagsInput submits a set (D-2)', () => {
  it('repeats its name once per tag, so a tag may hold a comma', async () => {
    const wrapper = await render(() => h('form', [h(TagsInput, { name: 'tags', defaultValue: ['a,b', 'c'] })]));

    expect(new FormData(wrapper.get('form').element as HTMLFormElement).getAll('tags')).toEqual(['a,b', 'c']);
  });

  it('submits nothing for an empty set', async () => {
    const wrapper = await render(() => h('form', [h(TagsInput, { name: 'tags' })]));

    expect(new FormData(wrapper.get('form').element as HTMLFormElement).has('tags')).toBe(false);
  });
});

describe('an attribute that arrives after mount reaches the input', () => {
  it.each([
    ['EmailInput', EmailInput, {}],
    ['TelInput', TelInput, {}],
    ['UrlInput', UrlInput, {}],
    ['PercentInput', PercentInput, {}],
    ['CurrencyInput', CurrencyInput, {}],
    ['TypedConfirmField', TypedConfirmField, { expected: 'x' }],
  ])('%s', async (_name, component, props) => {
    const bag = shallowRef<Record<string, unknown>>({});
    const wrapper = await render(() => h(component as Component, { ...props, ...bag.value }));

    bag.value = { 'data-late': 'yes' };
    await settle();

    expect(wrapper.get('input').attributes('data-late')).toBe('yes');
  });
});

describe('a caller names and describes the inner field', () => {
  it('PhoneInput puts aria-label and aria-describedby on the number field', async () => {
    const wrapper = await inField(
      PhoneInput,
      { helper: 'Mobile' },
      { 'aria-label': 'Phone', 'aria-describedby': 'own' },
    );
    const input = wrapper.get('input[type=tel]');

    expect(input.attributes('aria-label')).toBe('Phone');
    expect(input.attributes('aria-describedby')!.split(' ')).toHaveLength(2);
    expect(input.attributes('aria-describedby')).toContain('own');
  });

  it('ChatComposerInput puts aria-label on the text area, not the form', async () => {
    const wrapper = await render(() => h(ChatComposerInput, { 'aria-label': 'Message' }));

    expect(wrapper.get('textarea').attributes('aria-label')).toBe('Message');
    expect(wrapper.get('form').attributes('aria-label')).toBeUndefined();
  });

  it('PinInput joins aria-describedby onto the first cell', async () => {
    const wrapper = await inField(PinInput, { helper: 'Sent by SMS' }, { 'aria-describedby': 'own' });
    const first = wrapper.get('input[autocomplete=one-time-code]');

    expect(first.attributes('aria-describedby')!.split(' ')).toHaveLength(2);
    expect(first.attributes('aria-describedby')).toContain('own');
  });
});

describe('a read-only group says so', () => {
  it.each([
    ['DurationInput', DurationInput],
    ['EditableInput', EditableInput],
  ])('%s describes itself as read only', async (_name, component) => {
    const wrapper = await inField(component as Component, { isReadOnly: true });
    const group = wrapper.get('[role=group]').element;
    const text = group
      .getAttribute('aria-describedby')!
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent ?? '');

    expect(text).toContain('Read only');
  });
});
