import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, mergeProps, nextTick, ref, toHandlers, useAttrs, useTemplateRef } from 'vue';
import { useTrackDrag } from '@src/presentation/forms/UseTrackDrag';

const Box = { left: 100, top: 50, right: 300, bottom: 150, width: 200, height: 100 } as DOMRect;

/** Mounts a track that takes its own press, 200 by 100 px at (100, 50) unless `box` says otherwise. */
function mountTrack(box: DOMRect = Box, attrs: Record<string, unknown> = {}) {
  const calls: Array<string> = [];
  const isInactive = ref(false);
  const Track = defineComponent({
    inheritAttrs: false,
    setup() {
      const el = useTemplateRef<HTMLElement>('el');
      const passthrough = useAttrs();
      const drag = useTrackDrag({
        el,
        isInactive,
        onStart: ({ x, y }) => calls.push(`start ${x} ${y}`),
        onMove: ({ x, y }) => calls.push(`move ${x} ${y}`),
        onEnd: () => calls.push('end'),
      });
      return () =>
        h('div', {
          ref: 'el',
          'data-dragging': drag.isDragging.value,
          ...mergeProps(passthrough, toHandlers(drag.listeners as never)),
        });
    },
  });
  const root = mount(Track, { attrs, attachTo: document.body }).get('div');
  root.element.getBoundingClientRect = () => box;
  return { root, calls, isInactive };
}

describe('useTrackDrag', () => {
  it('reports the press and each move as a place on the track, past its edges too', async () => {
    const { root, calls } = mountTrack();
    await root.trigger('pointerdown', { button: 0, pointerId: 1, clientX: 150, clientY: 75 });
    expect(root.attributes('data-dragging')).toBe('true');
    await root.trigger('pointermove', { pointerId: 1, clientX: 200, clientY: 100 });
    await root.trigger('pointermove', { pointerId: 1, clientX: 400, clientY: 0 });
    await root.trigger('pointerup', { pointerId: 1 });
    expect(calls).toEqual(['start 0.25 0.25', 'move 0.25 0.25', 'move 0.5 0.5', 'move 1.5 -0.5', 'end']);
    expect(root.attributes('data-dragging')).toBe('false');
  });

  it('captures the pointer on the pressed element', async () => {
    const { root } = mountTrack();
    const capture = vi.fn();
    (root.element as HTMLElement).setPointerCapture = capture;
    await root.trigger('pointerdown', { button: 0, pointerId: 7, clientX: 150, clientY: 75 });
    expect(capture).toHaveBeenCalledWith(7);
  });

  it('starts a drag the browser refuses to capture, such as one of a pointer already lifted', async () => {
    const { root, calls } = mountTrack();
    (root.element as HTMLElement).setPointerCapture = () => {
      throw new DOMException('No active pointer with the given id is found.', 'NotFoundError');
    };
    await root.trigger('pointerdown', { button: 0, pointerId: 7, clientX: 150, clientY: 75 });
    expect(calls).toEqual(['start 0.25 0.25', 'move 0.25 0.25']);
  });

  it.each(['pointerup', 'pointercancel', 'lostpointercapture'])('ends once on %s', async (event) => {
    const { root, calls } = mountTrack();
    await root.trigger('pointerdown', { button: 0, pointerId: 1, clientX: 100, clientY: 50 });
    await root.trigger(event, { pointerId: 1 });
    await root.trigger('lostpointercapture', { pointerId: 1 });
    await root.trigger('pointermove', { pointerId: 1, clientX: 200, clientY: 100 });
    expect(calls).toEqual(['start 0 0', 'move 0 0', 'end']);
  });

  it('ignores another button, a second finger and a track without a size', async () => {
    const { root, calls } = mountTrack();
    await root.trigger('pointerdown', { button: 2, pointerId: 1, clientX: 100, clientY: 50 });
    expect(calls).toEqual([]);
    await root.trigger('pointerdown', { button: 0, pointerId: 1, clientX: 100, clientY: 50 });
    await root.trigger('pointerdown', { button: 0, pointerId: 2, clientX: 200, clientY: 100 });
    await root.trigger('pointermove', { pointerId: 2, clientX: 200, clientY: 100 });
    await root.trigger('pointerup', { pointerId: 2 });
    expect(calls).toEqual(['start 0 0', 'move 0 0']);

    const flat = mountTrack({ ...Box, width: 0 } as DOMRect);
    await flat.root.trigger('pointerdown', { button: 0, pointerId: 1, clientX: 100, clientY: 50 });
    expect(flat.calls).toEqual([]);
  });

  it('starts nothing while locked, and stops moving when it locks mid-drag', async () => {
    const { root, calls, isInactive } = mountTrack();
    isInactive.value = true;
    await root.trigger('pointerdown', { button: 0, pointerId: 1, clientX: 100, clientY: 50 });
    expect(calls).toEqual([]);
    isInactive.value = false;
    await root.trigger('pointerdown', { button: 0, pointerId: 1, clientX: 100, clientY: 50 });
    isInactive.value = true;
    await nextTick();
    await root.trigger('pointermove', { pointerId: 1, clientX: 200, clientY: 100 });
    await root.trigger('pointerup', { pointerId: 1 });
    expect(calls).toEqual(['start 0 0', 'move 0 0', 'end']);
  });

  it('hands the release its place, and none when the browser takes the pointer', async () => {
    const releases: Array<unknown> = [];
    const Track = defineComponent({
      setup() {
        const el = useTemplateRef<HTMLElement>('el');
        const drag = useTrackDrag({
          el,
          isInactive: false,
          onMove: () => undefined,
          onEnd: (_event, point) => releases.push(point),
        });
        return () => h('div', { ref: 'el', ...toHandlers(drag.listeners as never) });
      },
    });
    const root = mount(Track, { attachTo: document.body }).get('div');
    root.element.getBoundingClientRect = () => Box;
    await root.trigger('pointerdown', { button: 0, pointerId: 1, clientX: 100, clientY: 50 });
    await root.trigger('pointerup', { pointerId: 1, clientX: 200, clientY: 100 });
    await root.trigger('pointerdown', { button: 0, pointerId: 1, clientX: 100, clientY: 50 });
    await root.trigger('pointercancel', { pointerId: 1, clientX: 200, clientY: 100 });
    expect(releases).toEqual([{ x: 0.5, y: 0.5 }, null]);
  });

  it('leaves a press its caller prevented', async () => {
    const { root, calls } = mountTrack(Box, { onPointerdown: (event: Event) => event.preventDefault() });
    await root.trigger('pointerdown', { button: 0, pointerId: 1, clientX: 100, clientY: 50 });
    expect(calls).toEqual([]);
  });
});
