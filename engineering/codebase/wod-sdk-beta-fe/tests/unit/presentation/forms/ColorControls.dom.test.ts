import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, nextTick, type Component } from 'vue';
import { LocaleProvider } from '@src/foundation/i18n';
import {
  ColorArea,
  ColorInput,
  ColorPicker,
  ColorSliderInput,
  ColorSwatchPicker,
  ColorWheelInput,
  Field,
} from '@src/presentation/forms';

/** Gives an element the box a pointer is measured against. */
function size(node: Element, width: number, height: number): void {
  node.getBoundingClientRect = () => ({ left: 0, top: 0, width, height, right: width, bottom: height }) as DOMRect;
}

const emitted = (wrapper: VueWrapper, event = 'update:modelValue'): Array<unknown> =>
  (wrapper.emitted(event) ?? []).map(([value]) => value);

/** Sends a press, a move and a release of one pointer to an element. */
async function drag(wrapper: VueWrapper, selector: string, from: [number, number], to: [number, number]) {
  const node = wrapper.find(selector);
  await node.trigger('pointerdown', { button: 0, pointerId: 1, clientX: from[0], clientY: from[1] });
  await node.trigger('pointermove', { pointerId: 1, buttons: 1, clientX: to[0], clientY: to[1] });
  await node.trigger('pointerup', { pointerId: 1, clientX: to[0], clientY: to[1] });
}

describe('ColorSliderInput', () => {
  function slider(props: Record<string, unknown> = {}): VueWrapper {
    const wrapper = mount(ColorSliderInput, { props, attachTo: document.body });
    size(wrapper.get('[role=slider]').element, 200, 12);
    return wrapper;
  }

  it('drags along its track, past the edges too, and takes the focus', async () => {
    const wrapper = slider();
    await drag(wrapper, '[role=slider]', [50, 6], [400, 6]);
    expect(emitted(wrapper)).toEqual([90, 360]);
    expect(document.activeElement).toBe(wrapper.get('[role=slider]').element);
    expect(wrapper.get('[role=slider]').attributes('aria-valuenow')).toBe('360');
  });

  it('ignores a pointer that was pressed elsewhere and dragged over it', async () => {
    const wrapper = slider();
    await wrapper.get('[role=slider]').trigger('pointermove', { pointerId: 1, buttons: 1, clientX: 100, clientY: 6 });
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('steps with the arrows and pages, wraps a hue and reaches both ends', async () => {
    const wrapper = slider({ defaultValue: 359 });
    for (const key of ['ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'End', 'Home'])
      await wrapper.get('[role=slider]').trigger('keydown', { key });
    expect(emitted(wrapper)).toEqual([0, 1, 0, 10, 360, 0]);
  });

  it('keeps a fraction channel inside its range', async () => {
    const wrapper = slider({ channel: 'alpha', defaultValue: 0.95 });
    await wrapper.get('[role=slider]').trigger('keydown', { key: 'PageUp' });
    await wrapper.get('[role=slider]').trigger('keydown', { key: 'Home' });
    expect(emitted(wrapper)).toEqual([1, 0]);
  });

  it.each([
    ['hue', 200.4, '200°'],
    ['alpha', 0.256, '26%'],
  ])('reads a %s out in its own unit', (channel, modelValue, text) => {
    expect(slider({ channel, modelValue }).get('[role=slider]').attributes('aria-valuetext')).toBe(text);
  });

  it('runs left to right in a right-to-left page, its arrows too', async () => {
    const wrapper = mount(ColorSliderInput, {
      props: { defaultValue: 100 },
      attrs: { style: 'direction: rtl' },
      attachTo: document.body,
    });
    size(wrapper.get('[role=slider]').element, 200, 12);
    await wrapper.get('[role=slider]').trigger('keydown', { key: 'ArrowRight' });
    await drag(wrapper, '[role=slider]', [50, 6], [50, 6]);
    expect(emitted(wrapper)).toEqual([101, 90]);
  });

  it.each([
    ['hue', 'Farbton'],
    ['saturation', 'Sättigung'],
    ['value', 'Helligkeit'],
    ['alpha', 'Deckkraft'],
  ])('takes the localized name of the %s channel', (channel, name) => {
    const host = mount({
      render: () =>
        h(LocaleProvider, { messages: { [`ColorSliderInput.${channel}`]: name } }, () =>
          h(ColorSliderInput as Component, { channel }),
        ),
    });
    expect(host.get('[role=slider]').attributes('aria-label')).toBe(name);
  });
});

describe('ColorArea', () => {
  function area(props: Record<string, unknown> = {}): VueWrapper {
    const wrapper = mount(ColorArea, { props, attachTo: document.body });
    size(wrapper.element, 100, 100);
    return wrapper;
  }

  it('drags both axes, clamped to the square, and focuses the saturation slider', async () => {
    const wrapper = area();
    await drag(wrapper, '[role=group]', [25, 25], [150, -10]);
    expect(emitted(wrapper, 'update:saturation')).toEqual([0.25, 1]);
    expect(emitted(wrapper, 'update:value')).toEqual([0.75, 1]);
    expect(document.activeElement).toBe(wrapper.findAll('[role=slider]')[0]!.element);
  });

  it('ignores a pointer that was pressed elsewhere and dragged over it', async () => {
    const wrapper = area();
    await wrapper.trigger('pointermove', { pointerId: 1, buttons: 1, clientX: 20, clientY: 20 });
    expect(wrapper.emitted('update:saturation')).toBeUndefined();
  });
});

describe('ColorArea axes', () => {
  it('reports the axis a key moved and never the other, one outside its range included', async () => {
    const wrapper = mount(ColorArea, { props: { saturation: 0.5, value: 1.5 } });
    await wrapper.findAll('[role=slider]')[0]!.trigger('keydown', { key: 'ArrowRight' });
    expect(emitted(wrapper, 'update:saturation')).toEqual([0.51]);
    expect(wrapper.emitted('update:value')).toBeUndefined();
  });

  it('marks both axes invalid with their field', () => {
    const host = mount({ render: () => h(Field, { label: 'Tint', error: 'Pick one' }, () => h(ColorArea)) });
    expect(host.findAll('[role=slider]').map((axis) => axis.attributes('aria-invalid'))).toEqual(['true', 'true']);
  });
});

describe('ColorWheelInput', () => {
  function wheel(props: Record<string, unknown> = {}): VueWrapper {
    const wrapper = mount(ColorWheelInput, { props, attachTo: document.body });
    size(wrapper.element, 200, 200);
    return wrapper;
  }

  async function press(wrapper: VueWrapper, key: string): Promise<void> {
    await wrapper.get('[role=slider]').trigger('keydown', { key });
  }

  it('raises the hue with ArrowUp and ArrowRight and lowers it with ArrowDown and ArrowLeft', async () => {
    const wrapper = wheel({ defaultValue: 100 });
    for (const key of ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft']) await press(wrapper, key);
    expect(emitted(wrapper)).toEqual([101, 102, 101, 100]);
  });

  it('pages by ten steps, takes Home and End and wraps past the top', async () => {
    const wrapper = wheel({ defaultValue: 355 });
    for (const key of ['PageUp', 'PageDown', 'End', 'Home']) await press(wrapper, key);
    expect(emitted(wrapper)).toEqual([5, 355, 359, 0]);
  });

  it('reads a supplied hue out inside the circle, in degrees', () => {
    const attributes = wheel({ modelValue: -30 }).attributes();
    expect([attributes['aria-valuenow'], attributes['aria-valuetext']]).toEqual(['330', '330°']);
  });

  it('takes the hue from the angle of the pointer, clockwise from the top', async () => {
    const wrapper = wheel();
    await drag(wrapper, '[role=slider]', [200, 100], [100, 200]);
    await drag(wrapper, '[role=slider]', [0, 100], [100, 0]);
    expect(emitted(wrapper)).toEqual([90, 180, 270, 0]);
    expect(document.activeElement).toBe(wrapper.element);
  });
});

describe('ColorInput', () => {
  it('draws the invalid surface from its own flag or the field', () => {
    const own = mount(ColorInput, { props: { isInvalid: true } });
    expect(own.get('input').attributes('aria-invalid')).toBe('true');

    const host = mount({ render: () => h(Field, { label: 'Tint', error: 'Pick one' }, () => h(ColorInput)) });
    expect(host.get('input').attributes('aria-invalid')).toBe('true');

    const plain = mount(ColorInput);
    expect(plain.get('input').attributes('aria-invalid')).toBeUndefined();
  });

  it('commits a typed hex on Enter and reverts one that is none', async () => {
    const wrapper = mount(ColorInput, { props: { defaultValue: '#000000' } });
    const input = wrapper.get('input');
    await input.setValue('f80');
    await input.trigger('keydown', { key: 'Enter' });
    expect(emitted(wrapper)).toEqual(['#ff8800']);
    expect((input.element as HTMLInputElement).value).toBe('#ff8800');

    await input.setValue('nope');
    await input.trigger('blur');
    expect((input.element as HTMLInputElement).value).toBe('#ff8800');
  });
});

describe('ColorInput drafts', () => {
  it.each(['#11223344', '#FFF', 'rebeccapurple'])('leaves %s alone when the reader only tabs through', async (hex) => {
    const wrapper = mount(ColorInput, { props: { modelValue: hex } });
    await wrapper.get('input').trigger('focus');
    await wrapper.get('input').trigger('blur');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(wrapper.get('input').element.value).toBe(hex);
  });

  it('goes back to the held colour when its owner declines the typed one', async () => {
    const wrapper = mount(ColorInput, { props: { modelValue: '#000000' } });
    await wrapper.get('input').setValue('#ffffff');
    await wrapper.get('input').trigger('blur');
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(emitted(wrapper)).toEqual(['#ffffff']);
    expect(wrapper.get('input').element.value).toBe('#000000');
  });

  it('commits an emptied field as no colour', async () => {
    const wrapper = mount(ColorInput, { props: { defaultValue: '#000000' } });
    await wrapper.get('input').setValue('');
    await wrapper.get('input').trigger('blur');
    expect(emitted(wrapper)).toEqual([null]);
  });
});

describe('ColorSwatchPicker', () => {
  it('presses the swatch of the held colour whatever its letter case, and reports no pick of it', async () => {
    const wrapper = mount(ColorSwatchPicker, { props: { colors: ['#EF4444', '#22C55E'], modelValue: '#ef4444' } });
    const swatches = wrapper.findAll('button');
    expect(swatches.map((swatch) => swatch.attributes('aria-pressed'))).toEqual(['true', 'false']);
    await swatches[0]!.trigger('click');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    await swatches[1]!.trigger('click');
    expect(emitted(wrapper)).toEqual(['#22C55E']);
  });
});

describe('ColorPicker panel', () => {
  /** Mounts a picker with its panel in place, and returns what the panel's controls draw. */
  function open(props: Record<string, unknown>) {
    const inline = { template: '<div><slot /></div>' };
    const wrapper = mount(ColorPicker, { props, global: { stubs: { PopoverContent: inline } } });
    const area = wrapper.getComponent(ColorArea);
    const hue = wrapper.getComponent(ColorSliderInput);
    return {
      wrapper: wrapper as unknown as VueWrapper,
      area,
      hue,
      drawn: () => [hue.props('modelValue'), area.props('saturation'), area.props('value')],
    };
  }

  it('goes back to the held colour when its owner declines a drag', async () => {
    const { wrapper, area, hue, drawn } = open({ modelValue: '#ff0000' });
    area.vm.$emit('update:saturation', 0.5);
    area.vm.$emit('update:value', 0.5);
    await nextTick();
    await nextTick();
    expect(emitted(wrapper)).toHaveLength(2);
    expect(drawn()).toEqual([0, 1, 1]);

    hue.vm.$emit('update:modelValue', 120);
    await nextTick();
    await nextTick();
    expect(drawn()).toEqual([0, 1, 1]);
  });

  it('goes back to its first place when a declined drag leaves no colour held', async () => {
    const { wrapper, hue, drawn } = open({ modelValue: null });
    const first = drawn();
    hue.vm.$emit('update:modelValue', 10);
    await nextTick();
    await nextTick();
    expect(emitted(wrapper)).toHaveLength(1);
    expect(drawn()).toEqual(first);
  });

  it('stays where it was when the colour is cleared', async () => {
    const { wrapper, drawn } = open({ defaultValue: '#ff0000' });
    wrapper.getComponent(ColorInput).vm.$emit('update:modelValue', null);
    await nextTick();
    expect(emitted(wrapper)).toEqual([null]);
    expect(drawn()).toEqual([0, 1, 1]);
  });

  it('keeps the hue while the colour passes through a grey, dragged or typed', async () => {
    const { wrapper, area, drawn } = open({ defaultValue: '#0000ff' });
    area.vm.$emit('update:saturation', 0);
    await nextTick();
    expect(emitted(wrapper)).toEqual(['#ffffff']);
    expect(drawn()).toEqual([240, 0, 1]);

    wrapper.getComponent(ColorInput).vm.$emit('update:modelValue', '#808080');
    await nextTick();
    expect(drawn()).toEqual([240, 0, 128 / 255]);
  });

  it('reports no change for a hue turned on a grey, which keeps its hex', async () => {
    const { wrapper, hue, drawn } = open({ defaultValue: '#808080' });
    hue.vm.$emit('update:modelValue', 200);
    await nextTick();
    await nextTick();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(drawn()[0]).toBe(200);
  });

  it('reports no change for a held hex written another way', async () => {
    const { wrapper, area } = open({ modelValue: '#FF0000' });
    area.vm.$emit('update:saturation', 0.9999);
    await nextTick();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });
});

describe('hex text in a right-to-left page', () => {
  it('stays left to right, the hash first', () => {
    expect(mount(ColorInput).get('input').element.closest('[dir=ltr]')).not.toBeNull();
    expect(mount(ColorPicker).get('button .font-mono').attributes('dir')).toBe('ltr');
  });
});

describe('ColorPicker', () => {
  it('gives the field to its trigger alone, and leaves the panel widgets their own names', async () => {
    const host = mount(
      { render: () => h(Field, { label: 'Tint' }, () => h(ColorPicker, { presets: ['#ff0000'] })) },
      { attachTo: document.body },
    );
    const trigger = host.get('button[aria-haspopup]');
    await trigger.trigger('click');
    await nextTick();

    const id = trigger.attributes('id')!;
    expect(document.querySelectorAll(`[id="${id}"]`)).toHaveLength(1);
    const panel = document.querySelector('[role=dialog]')!;
    expect(panel.querySelector('[role=slider]')!.hasAttribute('aria-labelledby')).toBe(false);
    expect(panel.querySelector('input[type=text]')!.getAttribute('aria-label')).toBe('Hex color');
    const { exposed } = host.findComponent(ColorPicker).vm.$;
    expect((exposed as { el: { value: HTMLElement | null } }).el.value).toBe(trigger.element);
  });

  it('takes a trigger slot that arrives after mount, and drops it again', async () => {
    const host = mount({
      components: { ColorPicker },
      props: { isCustom: Boolean },
      template:
        '<ColorPicker><template v-if="isCustom" #trigger><button type="button">Pick</button></template></ColorPicker>',
    });
    expect(host.text()).toContain('#3b82f6');

    await host.setProps({ isCustom: true });
    expect(host.get('button').text()).toBe('Pick');

    await host.setProps({ isCustom: false });
    expect(host.text()).toContain('#3b82f6');
  });

  it('names a trigger nothing else names, and only that one', () => {
    expect(mount(ColorPicker).get('button').attributes('aria-label')).toBe('Pick a color');
    expect(
      mount(ColorPicker, { attrs: { 'aria-label': 'Ink' } })
        .get('button')
        .attributes('aria-label'),
    ).toBe('Ink');

    const host = mount({ render: () => h(Field, { label: 'Tint' }, () => h(ColorPicker)) });
    expect(host.get('button').attributes('aria-label')).toBeUndefined();
  });
});

describe('large steps', () => {
  it.each([
    ['ColorSliderInput', ColorSliderInput, 'update:modelValue', 20, 30],
    ['ColorWheelInput', ColorWheelInput, 'update:modelValue', 20, 30],
    ['ColorArea', ColorArea, 'update:saturation', 0.5, 0.6],
  ] as ReadonlyArray<[string, Component, string, number, number]>)(
    '%s moves an arrow with Shift ten steps',
    async (_name, component, event, from, to) => {
      const wrapper = mount(component, { props: { defaultValue: from, defaultSaturation: from } }) as VueWrapper;
      await wrapper.find('[role=slider]').trigger('keydown', { key: 'ArrowRight', shiftKey: true });
      expect(emitted(wrapper, event)).toEqual([to]);
    },
  );
});

describe('locked colour controls', () => {
  const controls: ReadonlyArray<[string, Component]> = [
    ['ColorSliderInput', ColorSliderInput],
    ['ColorArea', ColorArea],
    ['ColorWheelInput', ColorWheelInput],
  ];

  it.each(controls)('%s takes the field locks, and marks itself read-only', async (_name, component) => {
    for (const flag of ['isDisabled', 'isReadOnly']) {
      const host = mount({ render: () => h(Field, { label: 'Tint', [flag]: true }, () => h(component)) });
      const wrapper = host.findComponent(component) as unknown as VueWrapper;
      const target = wrapper.find('[role=group], [role=slider]');
      size(target.element, 100, 100);
      await target.trigger('pointerdown', { button: 0, pointerId: 1, clientX: 90, clientY: 90 });
      await wrapper.find('[role=slider]').trigger('keydown', { key: 'ArrowUp' });
      await nextTick();
      for (const event of ['update:modelValue', 'update:saturation', 'update:value'])
        expect(wrapper.emitted(event)).toBeUndefined();
      expect(target.attributes('data-readonly')).toBe(flag === 'isReadOnly' ? '' : undefined);
    }
  });
});
