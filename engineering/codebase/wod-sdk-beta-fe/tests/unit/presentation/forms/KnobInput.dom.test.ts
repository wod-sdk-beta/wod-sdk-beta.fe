import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import { Field, KnobInput } from '@src/presentation/forms';

/** Mounts a 64px knob at the page's corner, sized so a press lands on it. */
function knob(props: Record<string, unknown> = {}): VueWrapper {
  const wrapper = mount(KnobInput, { props, attachTo: document.body });
  const element = wrapper.element as HTMLElement;
  element.getBoundingClientRect = () => ({ left: 0, top: 0, width: 64, height: 64 }) as DOMRect;
  return wrapper;
}

const emitted = (wrapper: VueWrapper): Array<unknown> => (wrapper.emitted('update:modelValue') ?? []).map(([v]) => v);

async function press(wrapper: VueWrapper, key: string, isShift = false): Promise<void> {
  await wrapper.get('[role=slider]').trigger('keydown', { key, shiftKey: isShift });
}

/** Presses at y = 200 and moves the pointer up or down by `distance` pixels. */
async function drag(wrapper: VueWrapper, distance: number): Promise<void> {
  const slider = wrapper.get('[role=slider]');
  await slider.trigger('pointerdown', { button: 0, pointerId: 1, clientX: 32, clientY: 200 });
  await slider.trigger('pointermove', { pointerId: 1, clientX: 32, clientY: 200 - distance });
  await slider.trigger('pointerup', { pointerId: 1, clientX: 32, clientY: 200 - distance });
}

async function wheel(wrapper: VueWrapper, deltaY: number): Promise<WheelEvent> {
  const event = new WheelEvent('wheel', { deltaY, cancelable: true, bubbles: true });
  wrapper.get('[role=slider]').element.dispatchEvent(event);
  await nextTick();
  return event;
}

describe('KnobInput', () => {
  it('steps with the arrows, jumps with Shift and the Page keys, and stops at the ends', async () => {
    const wrapper = knob({ min: 0, max: 100, step: 1, defaultValue: 50 });
    await press(wrapper, 'ArrowUp');
    await press(wrapper, 'ArrowLeft', true);
    await press(wrapper, 'PageUp');
    await press(wrapper, 'PageDown');
    await press(wrapper, 'End');
    await press(wrapper, 'ArrowRight');
    await press(wrapper, 'Home');
    expect(emitted(wrapper)).toEqual([51, 41, 51, 41, 100, 0]);
  });

  it('keeps every value on the step grid, without floating-point residue', async () => {
    const wrapper = knob({ defaultValue: 0.1, step: 0.1 });
    await press(wrapper, 'ArrowUp');
    await press(wrapper, 'ArrowUp');
    await wheel(wrapper, -1);
    await drag(wrapper, 33);
    expect(emitted(wrapper)).toEqual([0.2, 0.3, 0.4, 0.6]);
  });

  it('picks nothing on the press, turns with the drag and takes the focus', async () => {
    const wrapper = knob({ min: 0, max: 100, step: 5, defaultValue: 42 });
    const slider = wrapper.get('[role=slider]');
    await slider.trigger('pointerdown', { button: 0, pointerId: 1, clientX: 32, clientY: 200 });
    expect(emitted(wrapper)).toEqual([]);
    expect(document.activeElement).toBe(slider.element);
    await slider.trigger('pointermove', { pointerId: 1, clientX: 32, clientY: 150 });
    await slider.trigger('pointerup', { pointerId: 1 });
    await slider.trigger('pointermove', { pointerId: 1, clientX: 32, clientY: 0 });
    expect(emitted(wrapper)).toEqual([65]);
  });

  it('turns by the wheel one step, and leaves a sideways scroll to the page', async () => {
    const wrapper = knob({ min: 0, max: 10, step: 1, defaultValue: 5 });
    expect((await wheel(wrapper, -40)).defaultPrevented).toBe(true);
    expect((await wheel(wrapper, 40)).defaultPrevented).toBe(true);
    expect((await wheel(wrapper, 0)).defaultPrevented).toBe(false);
    expect(emitted(wrapper)).toEqual([6, 5]);
  });

  it('shows and submits the value kept inside the bounds, and hides the readout on request', () => {
    const host = mount({ render: () => h('form', h(KnobInput, { modelValue: 80, name: 'gain' })) });
    const slider = host.get('[role=slider]');
    expect(slider.attributes('aria-valuenow')).toBe('1');
    expect(slider.text()).toBe('1.00');
    expect(new FormData(host.element as HTMLFormElement).get('gain')).toBe('1');
    expect(knob({ showValue: false }).text()).toBe('');
  });

  it('reads its value out as the text it shows', async () => {
    const wrapper = knob({ max: 100, step: 1, defaultValue: 40, format: (value: number) => `${value} dB` });
    expect(wrapper.attributes('aria-valuetext')).toBe('40 dB');
    await press(wrapper, 'ArrowUp');
    expect(wrapper.attributes('aria-valuetext')).toBe('41 dB');
  });

  it('draws the track of a full turn, whose ends would meet and draw nothing', () => {
    const path = knob({ arcDegrees: 360 }).get('path').attributes('d')!;
    const [, from, to] = /^M (.+) A \S+ \S+ \S+ \S+ \S+ (.+)$/.exec(path)!;
    expect(from).not.toBe(to);
  });

  it.each(['isDisabled', 'isReadOnly'])('takes the field %s: no key, drag or wheel changes it', async (flag) => {
    const host = mount({ render: () => h(Field, { label: 'Gain', [flag]: true }, () => h(KnobInput)) });
    const wrapper = host.findComponent(KnobInput) as unknown as VueWrapper;
    (wrapper.element as HTMLElement).getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 64, height: 64 }) as DOMRect;
    await press(wrapper, 'ArrowUp');
    await drag(wrapper, 100);
    await wheel(wrapper, -1);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    const slider = wrapper.get('[role=slider]');
    expect(slider.attributes('data-readonly')).toBe(flag === 'isReadOnly' ? '' : undefined);
    expect(slider.attributes('data-disabled')).toBe(flag === 'isDisabled' ? '' : undefined);
  });
});
