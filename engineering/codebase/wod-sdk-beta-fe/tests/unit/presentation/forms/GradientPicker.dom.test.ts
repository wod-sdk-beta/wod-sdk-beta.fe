import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { LocaleProvider } from '@src/foundation/i18n';
import { Field, GradientKind, GradientPicker, type GradientPickerValue } from '@src/presentation/forms';

const emitted = (wrapper: VueWrapper): Array<GradientPickerValue> =>
  (wrapper.emitted('update:modelValue') ?? []).map(([value]) => value as GradientPickerValue);

function kinds(wrapper: VueWrapper) {
  return wrapper.get('[aria-label="Gradient kind"]').findAll('button');
}

describe('GradientPicker', () => {
  it('picks the kind with a row of toggle buttons, and keeps one pressed', async () => {
    const wrapper = mount(GradientPicker);
    expect(kinds(wrapper).map((button) => button.text())).toEqual(['Linear', 'Radial', 'Conic']);
    expect(kinds(wrapper).map((button) => button.attributes('aria-pressed'))).toEqual(['true', 'false', 'false']);
    await kinds(wrapper)[0]!.trigger('click');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    await kinds(wrapper)[1]!.trigger('click');
    expect(emitted(wrapper).at(-1)?.kind).toBe(GradientKind.Radial);
    expect(wrapper.text()).toContain('radial-gradient(circle, #3b82f6 0%, #a855f7 100%)');
    expect(wrapper.find('[aria-label="Stop position"]').exists()).toBe(true);
    expect(wrapper.text()).not.toContain('Angle');
  });

  it('translates the kinds', () => {
    const host = mount({
      render: () => h(LocaleProvider, { messages: { 'GradientPicker.conic': 'Конус' } }, () => h(GradientPicker)),
    });
    expect(host.text()).toContain('Конус');
  });

  it('edits the angle and the stops, and submits the CSS', async () => {
    const host = mount({ render: () => h('form', h(GradientPicker, { name: 'fill' })) });
    const wrapper = host.findComponent(GradientPicker) as unknown as VueWrapper;
    await host.get('input[type=number]').setValue('400');
    await host.get('[aria-label="Stop color hex"]').setValue('#000000');
    await host.findAll('button').at(-1)!.trigger('click');
    expect(emitted(wrapper).at(-1)).toMatchObject({ angle: 360, stops: [{ color: '#000000' }, {}, { position: 100 }] });
    expect(new FormData(host.element as HTMLFormElement).get('fill')).toBe(
      'linear-gradient(360deg, #000000 0%, #a855f7 100%, #ffffff 100%)',
    );
    await host.findAll('[aria-label="Remove stop"]')[2]!.trigger('click');
    expect(emitted(wrapper).at(-1)?.stops).toHaveLength(2);
  });

  it('shows a short or translucent hex in the colour field, which reads six digits only', () => {
    const wrapper = mount(GradientPicker, {
      props: {
        modelValue: {
          kind: GradientKind.Linear,
          angle: 0,
          stops: [
            { color: '#f80', position: 0 },
            { color: '#11223344', position: 100 },
          ],
        },
      },
    });
    const fields = wrapper.findAll<HTMLInputElement>('input[type=color]').map((field) => field.element.value);
    expect(fields).toEqual(['#ff8800', '#112233']);
    expect(wrapper.text()).toContain('#f80 0%, #11223344 100%');
  });

  it('writes its hex fields and its CSS left to right in every page', () => {
    const wrapper = mount(GradientPicker);
    expect(wrapper.get('[aria-label="Stop color hex"]').attributes('dir')).toBe('ltr');
    expect(wrapper.get('code').attributes('dir')).toBe('ltr');
  });

  it('takes the field name and messages, and leaves its id on the editor alone', () => {
    const host = mount(
      { render: () => h(Field, { label: 'Fill', helper: 'Two stops or more' }, () => h(GradientPicker)) },
      { attachTo: document.body },
    );
    const root = host.getComponent(GradientPicker).element as HTMLElement;
    const id = host.get('label').attributes('for')!;
    expect(root.id).toBe(id);
    expect(root.getAttribute('aria-labelledby')).toBe(host.get('label').attributes('id'));
    expect(document.querySelectorAll(`[id="${id}"]`)).toHaveLength(1);
    expect(root.querySelector('[aria-label="Gradient kind"]')!.hasAttribute('aria-describedby')).toBe(false);
  });

  it('joins the caller description with the read-only one, and blocks every edit', async () => {
    const wrapper = mount(GradientPicker, { props: { isReadOnly: true }, attrs: { 'aria-describedby': 'note' } });
    expect(wrapper.attributes('aria-describedby')!.split(' ')).toContain('note');
    expect(wrapper.text()).toContain('Read only');
    await kinds(wrapper)[1]!.trigger('click');
    await wrapper.get('[aria-label="Stop color hex"]').setValue('#111111');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(kinds(wrapper)[1]!.attributes('disabled')).toBeUndefined();
  });
});
