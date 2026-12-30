import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, shallowRef, type VNodeChild } from 'vue';
import { useFormControl } from '@src/foundation/primitives';
import { Field } from '@src/presentation/forms/field';
import { InputState } from '@src/presentation/forms/InputStyles';
import {
  useFieldControl,
  type FieldControl,
  type FieldControlOptions,
  type FieldControlProps,
} from '@src/presentation/forms/UseFieldControl';
import { SelectPicker } from '@src/presentation/forms/selectPicker';
import { isolateFieldWiring } from '@src/presentation/forms/UseFieldWiring';
import { settle } from '../../../support/Async';

interface ProbeSetup {
  readonly props?: FieldControlProps;
  readonly options?: FieldControlOptions;
  /** The `Field` around the control; none renders the control alone. */
  readonly field?: Record<string, unknown>;
  readonly attrs?: Record<string, unknown>;
  readonly children?: () => VNodeChild;
}

/** Mounts a control built on the composable and hands its live object back. */
async function mountControl(setup: ProbeSetup = {}) {
  let control!: FieldControl;
  const attrs = shallowRef(setup.attrs ?? {});
  const Control = defineComponent({
    inheritAttrs: false,
    setup() {
      control = useFieldControl(setup.props ?? {}, setup.options);
      return () => h('span', { id: control.id }, setup.children?.() as string);
    },
  });
  const render = () => h(Control, attrs.value);
  const wrapper = mount(
    defineComponent({ render: () => (setup.field ? h(Field, { label: 'Name', ...setup.field }, render) : render()) }),
    { attachTo: document.body },
  );
  /* Helper and error chrome register on mount; `describedBy` resolves one flush later. */
  await nextTick();
  await nextTick();
  return { control, attrs, wrapper };
}

describe('useFieldControl', () => {
  it('stands alone with every flag off', async () => {
    const { control } = await mountControl();
    expect(control).toMatchObject({
      field: null,
      id: undefined,
      state: InputState.Default,
      isDisabled: false,
      isReadOnly: false,
      isInactive: false,
      isRequired: false,
      isInvalid: false,
      labelledBy: undefined,
      describedBy: undefined,
    });
  });

  it('takes the id, name, description, flags and state of its field', async () => {
    const { control, wrapper } = await mountControl({
      field: { error: 'Enter a name', isDisabled: true, isReadOnly: true, isRequired: true },
    });
    const label = wrapper.get('label');
    expect(control.id).toBe(label.attributes('for'));
    expect(control.labelledBy).toBe(label.attributes('id'));
    expect(document.getElementById(control.describedBy!)?.textContent).toContain('Enter a name');
    expect(control).toMatchObject({
      state: InputState.Invalid,
      isDisabled: true,
      isReadOnly: true,
      isInactive: true,
      isRequired: true,
      isInvalid: true,
    });
  });

  it('lets an own prop outrank the field, `false` included', async () => {
    const { control } = await mountControl({
      field: { error: 'Enter a name', isDisabled: true, isReadOnly: true, isRequired: true },
      props: { id: 'own', isDisabled: false, isReadOnly: false, isRequired: false, isInvalid: false },
    });
    expect(control).toMatchObject({
      id: 'own',
      state: InputState.Default,
      isInactive: false,
      isRequired: false,
      isInvalid: false,
    });
  });

  it('draws its own isInvalid', async () => {
    expect((await mountControl({ props: { isInvalid: true } })).control.state).toBe(InputState.Invalid);
  });

  it('joins the caller description to the field one, each id once', async () => {
    const { control, attrs } = await mountControl({
      field: { helper: 'Used on receipts' },
      attrs: { 'aria-describedby': 'extra' },
    });
    const [field] = control.describedBy!.split(' ');
    expect(control.describedBy).toBe(`${field} extra`);
    attrs.value = { 'aria-describedby': `extra ${field}` };
    await nextTick();
    expect(control.describedBy).toBe(`${field} extra`);
  });

  it('names the control by the caller first', async () => {
    const named = await mountControl({ field: {}, attrs: { 'aria-label': 'Own name' } });
    expect(named.control.ariaLabel).toBe('Own name');
    expect(named.control.labelledBy).toBeUndefined();
    const labelled = await mountControl({ field: {}, attrs: { 'aria-labelledby': 'heading' } });
    expect(labelled.control.labelledBy).toBe('heading');
  });

  it('describes a read-only control whose role cannot carry the state, unless it is disabled', async () => {
    const readOnly = await mountControl({ props: { isReadOnly: true }, options: { hasReadOnlyHint: true } });
    expect(readOnly.control.readOnlyHintId).toBeTruthy();
    expect(readOnly.control.describedBy).toBe(readOnly.control.readOnlyHintId);
    const disabled = await mountControl({
      props: { isReadOnly: true, isDisabled: true },
      options: { hasReadOnlyHint: true },
    });
    expect(disabled.control.readOnlyHintId).toBeUndefined();
    const native = await mountControl({ props: { isReadOnly: true } });
    expect(native.control.describedBy).toBeUndefined();
  });

  it('passes on what the control does not own, and an attribute that arrives after mount', async () => {
    const { control, attrs } = await mountControl({ options: { owned: ['value', 'form'] } });
    expect(control.passthroughAttrs).toEqual({});
    attrs.value = { class: 'w-40', value: 'x', form: 'editor', 'aria-describedby': 'extra', title: 'Late' };
    await nextTick();
    expect(control.passthroughAttrs).toEqual({ title: 'Late' });
    expect(control.formId).toBe('editor');
  });

  it('gathers what a native text field binds, the caller attributes last', async () => {
    const { control } = await mountControl({
      props: { id: 'name', isReadOnly: true, isInvalid: true },
      attrs: { title: 'Full name', 'aria-describedby': 'extra' },
    });
    expect(control.inputAttrs).toEqual({
      id: 'name',
      disabled: false,
      readonly: true,
      required: false,
      'aria-invalid': true,
      'aria-describedby': 'extra',
      title: 'Full name',
    });
  });

  it('gathers what the root of a composite control binds, the caller attributes last', async () => {
    const { control } = await mountControl({
      props: { id: 'steps', isReadOnly: true, isInvalid: true },
      options: { hasReadOnlyHint: true },
      attrs: { title: 'Steps', 'aria-labelledby': 'heading' },
    });
    expect(control.groupAttrs).toEqual({
      id: 'steps',
      role: 'group',
      'aria-labelledby': 'heading',
      'aria-describedby': control.readOnlyHintId,
      'aria-disabled': undefined,
      'data-invalid': '',
      'data-readonly': '',
      title: 'Steps',
    });
    expect((await mountControl({ props: { isDisabled: true } })).control.groupAttrs['aria-disabled']).toBe(true);
  });

  it('keeps the wiring of a host from the controls it embeds, and leaves them the locks', async () => {
    let inner!: FieldControl;
    const Inner = defineComponent({
      setup() {
        inner = useFieldControl({}, { isHost: true });
        return () => h('i');
      },
    });
    const { control } = await mountControl({
      field: { error: 'Enter a name', isDisabled: true, isRequired: true },
      options: { isHost: true },
      children: () => h(Inner),
    });
    expect(control.id).toBeTruthy();
    expect(inner).toMatchObject({ field: null, id: undefined, isRequired: false, isInvalid: false, isDisabled: true });
  });

  it('keeps the field from a plain control inside a host, which would repeat its id', async () => {
    let inner!: FieldControl;
    const Inner = defineComponent({
      setup() {
        inner = useFieldControl({});
        return () => h('i');
      },
    });
    await mountControl({
      field: { error: 'Enter a name', isReadOnly: true, isRequired: true },
      options: { isHost: true },
      children: () => h(Inner),
    });
    expect(inner).toMatchObject({
      id: undefined,
      labelledBy: undefined,
      describedBy: undefined,
      isRequired: false,
      isInvalid: false,
      isReadOnly: true,
    });
  });
});

describe('isolateFieldWiring', () => {
  it('hands down the locks of the composite, outside a field too, and nothing else', async () => {
    const seen: Array<ReturnType<typeof useFormControl>> = [];
    const Inner = defineComponent({
      setup() {
        seen.push(useFormControl());
        return () => h('i');
      },
    });
    const locks = shallowRef({ isDisabled: false, isReadOnly: true });
    const Composite = defineComponent({
      setup() {
        isolateFieldWiring({
          get isDisabled() {
            return locks.value.isDisabled;
          },
          get isReadOnly() {
            return locks.value.isReadOnly;
          },
        });
        return () => h(Inner);
      },
    });
    mount(Composite);
    expect(seen[0]).toMatchObject({ id: undefined, isDisabled: false, isReadOnly: true, isRequired: false });
    locks.value = { isDisabled: true, isReadOnly: false };
    expect(seen[0]).toMatchObject({ isDisabled: true, isReadOnly: false });
  });
});

it('wires the control of a Field that stands inside a host', async () => {
  const Host = defineComponent({
    setup() {
      isolateFieldWiring({ isDisabled: false, isReadOnly: true });
      return () => h(Field, { label: 'Inner' }, () => h(SelectPicker, { options: [{ value: 'a', label: 'A' }] }));
    },
  });
  const wrapper = mount({ render: () => h(Field, { label: 'Outer' }, () => h(Host)) }, { attachTo: document.body });
  await settle();
  const label = wrapper.findAll('label').find((node) => node.text() === 'Inner')!;
  const trigger = wrapper.get('[role=combobox]');
  expect(trigger.attributes('id')).toBe(label.attributes('for'));
  expect(trigger.attributes('data-readonly') ?? trigger.attributes('aria-readonly')).toBeDefined();
});
