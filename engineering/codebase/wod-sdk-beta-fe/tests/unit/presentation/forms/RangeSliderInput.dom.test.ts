import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, nextTick, ref } from 'vue';
import { LocaleProvider } from '@src/foundation/i18n';
import { RangeSliderInput, type RangeSliderValue } from '@src/presentation/forms';

const wrappers: Array<VueWrapper> = [];
afterEach(() => wrappers.splice(0).forEach((wrapper) => wrapper.unmount()));

function mounted<T extends VueWrapper>(wrapper: T): T {
  wrappers.push(wrapper);
  return wrapper;
}

/** Mounts a slider whose track is 200 px wide at x = 0, two pixels per unit. */
function slider(props: Record<string, unknown> = {}): VueWrapper {
  const wrapper = mount(RangeSliderInput, { props, attachTo: document.body });
  wrappers.push(wrapper);
  const track = wrapper.get('[role=group] > div').element as HTMLElement;
  track.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 8 }) as DOMRect;
  return wrapper as unknown as VueWrapper;
}

const values = (wrapper: VueWrapper): Array<number> =>
  wrapper.findAll('[role=slider]').map((thumb) => Number(thumb.attributes('aria-valuenow')));

async function drag(wrapper: VueWrapper, from: number, ...to: ReadonlyArray<number>): Promise<void> {
  await wrapper.trigger('pointerdown', { button: 0, pointerId: 1, clientX: from, clientY: 4 });
  for (const clientX of to) await wrapper.trigger('pointermove', { pointerId: 1, clientX, clientY: 4 });
  await wrapper.trigger('pointerup', { pointerId: 1, clientX: to.at(-1) ?? from, clientY: 4 });
}

function thumbs(wrapper: VueWrapper): Array<HTMLElement> {
  return wrapper.findAll<HTMLElement>('[role=slider]').map((node) => node.element);
}

function key(target: Element, name: string): void {
  target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
}

describe('RangeSliderInput drags', () => {
  it('moves the only thumb that can when both rest at one end, whichever side is pressed', async () => {
    const high = slider({ defaultValue: [100, 100] });
    await drag(high, 204, 100);
    expect(values(high)).toEqual([50, 100]);

    const low = slider({ defaultValue: [0, 0] });
    await drag(low, -4, 100);
    expect(values(low)).toEqual([0, 50]);
  });

  it('commits nothing for a press that moved no thumb', async () => {
    const wrapper = slider({ defaultValue: [20, 80] });
    await drag(wrapper, 160);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(wrapper.emitted('commit')).toBeUndefined();
  });

  it('shows the range its owner holds through a drag the owner declines', async () => {
    const wrapper = slider({ modelValue: [20, 80] as RangeSliderValue });
    await drag(wrapper, 160, 120, 100);
    expect(values(wrapper)).toEqual([20, 80]);
    expect(wrapper.emitted('commit')).toEqual([[[20, 50]]]);
  });

  it('follows one of two pointers, and frees the track when the browser takes that one', async () => {
    const wrapper = slider({ defaultValue: [20, 80] });
    await wrapper.trigger('pointerdown', { button: 0, pointerId: 1, clientX: 150, clientY: 4 });
    await wrapper.trigger('pointerdown', { button: 0, pointerId: 2, clientX: 10, clientY: 4 });
    await wrapper.trigger('pointermove', { pointerId: 2, clientX: 20, clientY: 4 });
    expect(values(wrapper)).toEqual([20, 75]);
    await wrapper.trigger('lostpointercapture', { pointerId: 1 });
    expect(wrapper.emitted('commit')).toHaveLength(1);
    await wrapper.trigger('pointerdown', { button: 0, pointerId: 3, clientX: 20, clientY: 4 });
    expect(values(wrapper)).toEqual([10, 75]);
  });
});

it('moves an arrow with Shift as far as a Page key', async () => {
  const wrapper = slider({ defaultValue: [20, 80] });
  wrapper
    .get('[role=slider]')
    .element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }));
  await nextTick();
  expect(values(wrapper)).toEqual([30, 80]);
});

describe('RangeSliderInput', () => {
  it('names both thumbs and bounds each by the other', () => {
    const wrapper = slider({ defaultValue: [20, 60], minDistance: 5 });
    const [start, end] = thumbs(wrapper);
    expect(start!.getAttribute('aria-label')).toBe('Minimum');
    expect(end!.getAttribute('aria-label')).toBe('Maximum');
    expect(start!.getAttribute('aria-valuemax')).toBe('55');
    expect(end!.getAttribute('aria-valuemin')).toBe('25');
    expect(values(wrapper)).toEqual([20, 60]);
  });

  it('steps a thumb with the arrows, pages and edges, and reports each settled range', async () => {
    const wrapper = slider({ defaultValue: [10, 50], minDistance: 10 });
    const [start, end] = thumbs(wrapper);
    key(start!, 'ArrowRight');
    await nextTick();
    key(start!, 'PageUp');
    await nextTick();
    expect(values(wrapper)).toEqual([21, 50]);
    key(start!, 'End');
    await nextTick();
    expect(values(wrapper)).toEqual([40, 50]);
    key(end!, 'Home');
    await nextTick();
    expect(values(wrapper)).toEqual([40, 50]);
    key(end!, 'ArrowDown');
    await nextTick();
    expect(values(wrapper)).toEqual([40, 50]);
    expect(wrapper.emitted('update:modelValue')).toEqual([[[11, 50]], [[21, 50]], [[40, 50]]]);
    expect(wrapper.emitted('commit')).toEqual([[[11, 50]], [[21, 50]], [[40, 50]]]);
  });

  it('drags the nearer thumb and commits once when the pointer lifts', async () => {
    const wrapper = slider();
    const root = wrapper.get('[role=group]');
    await root.trigger('pointerdown', { button: 0, clientX: 150, pointerId: 1 });
    expect(document.activeElement).toBe(thumbs(wrapper)[1]);
    await root.trigger('pointermove', { clientX: 190, pointerId: 1 });
    await root.trigger('pointermove', { clientX: 10, pointerId: 1 });
    await root.trigger('pointerup', { clientX: 10, pointerId: 1 });
    expect(values(wrapper)).toEqual([0, 5]);
    expect(wrapper.emitted('update:modelValue')).toEqual([[[0, 75]], [[0, 95]], [[0, 5]]]);
    expect(wrapper.emitted('commit')).toEqual([[[0, 5]]]);
  });

  it('mirrors the pointer and arrow directions right to left', async () => {
    const wrapper = slider({ style: 'direction: rtl' });
    await wrapper.get('[role=group]').trigger('pointerdown', { button: 0, clientX: 180, pointerId: 1 });
    await wrapper.get('[role=group]').trigger('pointerup', { pointerId: 1 });
    expect(values(wrapper)).toEqual([10, 100]);
    key(thumbs(wrapper)[0]!, 'ArrowLeft');
    await nextTick();
    expect(values(wrapper)).toEqual([11, 100]);
  });

  it('requests changes without applying them while controlled and commits the requested range', async () => {
    const wrapper = slider({ modelValue: [30, 70] as RangeSliderValue });
    key(thumbs(wrapper)[1]!, 'ArrowUp');
    await nextTick();
    expect(values(wrapper)).toEqual([30, 70]);
    expect(wrapper.emitted('update:modelValue')).toEqual([[[30, 71]]]);
    expect(wrapper.emitted('commit')).toEqual([[[30, 71]]]);
  });

  it('orders, clamps and snaps a supplied range without floating-point residue', async () => {
    const wrapper = slider({ min: 0, max: 1, step: 0.1, defaultValue: [0.9, -3] as RangeSliderValue });
    expect(values(wrapper)).toEqual([0, 0.9]);
    key(thumbs(wrapper)[0]!, 'ArrowRight');
    await nextTick();
    key(thumbs(wrapper)[0]!, 'ArrowRight');
    await nextTick();
    key(thumbs(wrapper)[0]!, 'ArrowRight');
    await nextTick();
    expect(thumbs(wrapper)[0]!.getAttribute('aria-valuenow')).toBe('0.3');
  });

  it('blocks disabled and read-only edits and submits both ends under one name', async () => {
    const value = ref<'disabled' | 'readonly'>('readonly');
    const wrapper = mounted(
      mount(
        defineComponent({
          setup: () => () =>
            h('form', [
              h(RangeSliderInput, {
                name: 'price',
                defaultValue: [5, 50],
                isDisabled: value.value === 'disabled',
                isReadOnly: value.value === 'readonly',
              }),
            ]),
        }),
        { attachTo: document.body },
      ),
    );
    const picker = wrapper.findComponent(RangeSliderInput);
    key(thumbs(wrapper)[0]!, 'ArrowRight');
    expect(picker.emitted('update:modelValue')).toBeUndefined();
    expect(new FormData(wrapper.get('form').element as HTMLFormElement).getAll('price')).toEqual(['5', '50']);
    value.value = 'disabled';
    await nextTick();
    expect(thumbs(wrapper).every((thumb) => thumb.tabIndex === -1)).toBe(true);
    expect(new FormData(wrapper.get('form').element as HTMLFormElement).getAll('price')).toEqual([]);
  });

  it('formats thumb value text and takes localized thumb names', () => {
    const wrapper = mounted(
      mount(
        defineComponent({
          render: () =>
            h(LocaleProvider, { messages: { 'RangeSliderInput.startLabel': 'Von' } }, () =>
              h(RangeSliderInput, { formatValue: (v: number) => `$${v}` }),
            ),
        }),
      ),
    );
    const [start, end] = wrapper.findAll('[role=slider]');
    expect(start!.attributes('aria-label')).toBe('Von');
    expect(end!.attributes('aria-label')).toBe('Maximum');
    expect(end!.attributes('aria-valuetext')).toBe('$100');
  });
});
