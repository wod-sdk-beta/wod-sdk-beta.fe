import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import { Field } from '@src/presentation/forms/field';
import PointInput from '@src/presentation/forms/pointInput/PointInput.vue';

const wrappers: Array<VueWrapper> = [];
afterEach(() => wrappers.splice(0).forEach((wrapper) => wrapper.unmount()));

/** Gives the surface a 100 by 100 px box at the page's corner. */
function sized(element: Element): void {
  element.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 }) as DOMRect;
}

describe('PointInput', () => {
  it('supports keyboard movement, clamping and gesture events', async () => {
    const wrapper = mount(PointInput, {
      attrs: { 'aria-label': 'Texture anchor' },
      props: { defaultValue: { x: 0.95, y: 0.5 }, step: 0.1 },
    });
    wrappers.push(wrapper);
    const slider = wrapper.get('[role="slider"]');
    await slider.trigger('keydown', { key: 'ArrowRight' });
    await slider.trigger('keyup', { key: 'ArrowRight' });
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([{ x: 1, y: 0.5 }]);
    expect(wrapper.emitted('interaction-start')).toHaveLength(1);
    expect(wrapper.emitted('interaction-end')).toHaveLength(1);
    await slider.trigger('keydown', { key: 'Home' });
    expect(slider.attributes('aria-valuetext')).toBe('x 0%, y 0%');
  });

  it('maps captured pointer coordinates into model updates', async () => {
    const wrapper = mount(PointInput, {
      attrs: { 'aria-label': 'Texture anchor' },
      props: { defaultValue: { x: 0.5, y: 0.5 } },
    });
    wrappers.push(wrapper);
    const element = wrapper.get('[role="slider"]').element as HTMLDivElement;
    let captured = false;
    element.getBoundingClientRect = () =>
      ({ left: 10, top: 20, width: 200, height: 100, right: 210, bottom: 120, x: 10, y: 20, toJSON() {} }) as DOMRect;
    element.setPointerCapture = () => {
      captured = true;
    };
    element.hasPointerCapture = () => captured;
    element.releasePointerCapture = () => {
      captured = false;
    };
    await wrapper.get('[role="slider"]').trigger('pointerdown', { pointerId: 1, clientX: 60, clientY: 95 });
    await wrapper.get('[role="slider"]').trigger('pointerup', { pointerId: 1, clientX: 210, clientY: 20 });
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([{ x: 1, y: 0 }]);
    expect(wrapper.emitted('interaction-start')).toHaveLength(1);
    expect(wrapper.emitted('interaction-end')).toHaveLength(1);
  });

  it('removes disabled controls from tab order and suppresses input', async () => {
    const wrapper = mount(PointInput, {
      attrs: { 'aria-label': 'Texture anchor' },
      props: { isDisabled: true },
    });
    wrappers.push(wrapper);
    const slider = wrapper.get('[role="slider"]');
    expect(slider.attributes('tabindex')).toBe('-1');
    expect(slider.attributes('aria-disabled')).toBe('true');
    await slider.trigger('keydown', { key: 'End' });
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it.each(['isDisabled', 'isReadOnly'])('takes the field %s and then ignores keys and the pointer', async (flag) => {
    const wrapper = mount({
      render: () => h(Field, { label: 'Anchor', [flag]: true }, () => h(PointInput, { 'aria-label': 'Anchor' })),
    });
    wrappers.push(wrapper);
    const slider = wrapper.get('[role="slider"]');
    const element = slider.element as HTMLDivElement;
    element.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 }) as DOMRect;
    element.setPointerCapture = () => undefined;
    await slider.trigger('keydown', { key: 'ArrowRight' });
    await slider.trigger('pointerdown', { button: 0, pointerId: 1, clientX: 90, clientY: 90 });
    expect(wrapper.findComponent(PointInput).emitted('update:modelValue')).toBeUndefined();
    expect(wrapper.findComponent(PointInput).emitted('interaction-start')).toBeUndefined();
  });

  it('reports an interaction end only for a gesture that started', async () => {
    const wrapper = mount(PointInput, { attrs: { 'aria-label': 'Anchor' } });
    wrappers.push(wrapper);
    const slider = wrapper.get('[role="slider"]');
    await slider.trigger('keyup', { key: 'Tab' });
    await slider.trigger('blur');
    expect(wrapper.emitted('interaction-end')).toBeUndefined();
  });

  it('takes focus on a press, so the arrows go on from the picked point', async () => {
    const wrapper = mount(PointInput, { attachTo: document.body });
    wrappers.push(wrapper);
    const slider = wrapper.get('[role="slider"]');
    const element = slider.element as HTMLDivElement;
    element.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 }) as DOMRect;
    element.setPointerCapture = () => undefined;
    element.hasPointerCapture = () => true;
    await slider.trigger('pointerdown', { button: 0, pointerId: 1, clientX: 50, clientY: 50 });
    expect(document.activeElement).toBe(element);
  });

  it('reports nothing for a move that leaves the point where it is', async () => {
    const wrapper = mount(PointInput, { props: { defaultValue: { x: 1, y: 0.5 } } });
    wrappers.push(wrapper);
    const slider = wrapper.get('[role="slider"]');
    sized(slider.element);
    await slider.trigger('keydown', { key: 'ArrowRight' });
    await slider.trigger('keyup', { key: 'ArrowRight' });
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();

    await slider.trigger('pointerdown', { button: 0, pointerId: 1, clientX: 20, clientY: 30 });
    await slider.trigger('pointerup', { pointerId: 1, clientX: 20, clientY: 30 });
    expect(wrapper.emitted('update:modelValue')).toEqual([[{ x: 0.2, y: 0.3 }]]);
  });

  it('keeps a drag that loses the focus one gesture until the release', async () => {
    const wrapper = mount(PointInput);
    wrappers.push(wrapper);
    const slider = wrapper.get('[role="slider"]');
    sized(slider.element);
    await slider.trigger('pointerdown', { button: 0, pointerId: 1, clientX: 20, clientY: 30 });
    await slider.trigger('blur');
    await slider.trigger('keyup', { key: 'ArrowRight' });
    expect(wrapper.emitted('interaction-end')).toBeUndefined();
    await slider.trigger('pointermove', { pointerId: 1, clientX: 40, clientY: 30 });
    await slider.trigger('pointerup', { pointerId: 1, clientX: 40, clientY: 30 });
    expect(wrapper.emitted('interaction-start')).toHaveLength(1);
    expect(wrapper.emitted('interaction-end')).toHaveLength(1);
  });

  it('goes back to its first point on a form reset', async () => {
    const host = mount(
      { render: () => h('form', [h(PointInput, { defaultValue: { x: 0.2, y: 0.4 } })]) },
      { attachTo: document.body },
    );
    wrappers.push(host);
    await host.get('[role="slider"]').trigger('keydown', { key: 'End' });
    expect(host.get('[role="slider"]').attributes('aria-valuetext')).toBe('x 100%, y 100%');
    (host.element as HTMLFormElement).reset();
    await nextTick();
    await nextTick();
    expect(host.get('[role="slider"]').attributes('aria-valuetext')).toBe('x 20%, y 40%');
  });

  it('carries the value the slider role requires', () => {
    const wrapper = mount(PointInput, { props: { defaultValue: { x: 0.25, y: 1 } } });
    wrappers.push(wrapper);
    expect(wrapper.get('[role="slider"]').attributes('aria-valuenow')).toBe('25');
  });

  it('moves up with ArrowUp and PageUp, and ten steps with Shift', async () => {
    const wrapper = mount(PointInput, { props: { step: 0.01 } });
    wrappers.push(wrapper);
    const slider = wrapper.get('[role="slider"]');
    await slider.trigger('keydown', { key: 'ArrowUp' });
    expect(slider.attributes('aria-valuetext')).toBe('x 50%, y 49%');
    await slider.trigger('keydown', { key: 'PageUp' });
    await slider.trigger('keydown', { key: 'ArrowLeft', shiftKey: true });
    expect(slider.attributes('aria-valuetext')).toBe('x 40%, y 39%');
  });

  it('names itself when neither the caller nor a field does', () => {
    const wrapper = mount(PointInput);
    wrappers.push(wrapper);
    expect(wrapper.get('[role="slider"]').attributes('aria-label')).toBe('Point');
  });
});
