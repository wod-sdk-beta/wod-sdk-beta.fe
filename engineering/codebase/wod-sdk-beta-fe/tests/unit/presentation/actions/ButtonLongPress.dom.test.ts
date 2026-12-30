import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Button from '@src/presentation/actions/button/Button.vue';
import { PressExtensions } from '@src/foundation/dom';

const Delay = PressExtensions.longPressDelayMs;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});

function pointer(type: string, init: { x?: number; y?: number } = {}): PointerEvent {
  return new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    button: 0,
    pointerId: 1,
    clientX: init.x ?? 0,
    clientY: init.y ?? 0,
  });
}

async function mountButton(attrs: Record<string, unknown>, props: Record<string, unknown> = {}) {
  const wrapper = mount(Button, { props, attrs, slots: { default: 'Hold' }, attachTo: document.body });
  await nextTick();
  return wrapper;
}

describe('Button long press runs on useLongPress', () => {
  it('an out-of-range delay clamps to the bound', async () => {
    const longPress = vi.fn();
    const wrapper = await mountButton({ onLongPress: longPress }, { longPressDelayMs: Delay.max * 10 });
    wrapper.get('button').element.dispatchEvent(pointer('pointerdown'));
    vi.advanceTimersByTime(Delay.default);
    expect(longPress).not.toHaveBeenCalled();
    vi.advanceTimersByTime(Delay.max - Delay.default);
    expect(longPress).toHaveBeenCalledTimes(1);
  });

  it('a delay below the floor clamps to the floor', async () => {
    const longPress = vi.fn();
    const wrapper = await mountButton({ onLongPress: longPress }, { longPressDelayMs: Delay.min - 150 });
    wrapper.get('button').element.dispatchEvent(pointer('pointerdown'));
    vi.advanceTimersByTime(Delay.min - 1);
    expect(longPress).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(longPress).toHaveBeenCalledTimes(1);
  });

  it('a hold that drifts 10px cancels', async () => {
    const longPress = vi.fn();
    const wrapper = await mountButton({ onLongPress: longPress });
    wrapper.get('button').element.dispatchEvent(pointer('pointerdown', { x: 0, y: 0 }));
    window.dispatchEvent(pointer('pointermove', { x: 0, y: 20 }));
    vi.advanceTimersByTime(Delay.default * 2);
    expect(longPress).not.toHaveBeenCalled();
  });

  it('a still hold fires once after the delay', async () => {
    const longPress = vi.fn();
    const wrapper = await mountButton({ onLongPress: longPress });
    wrapper.get('button').element.dispatchEvent(pointer('pointerdown'));
    vi.advanceTimersByTime(Delay.default);
    expect(longPress).toHaveBeenCalledTimes(1);
  });

  it('a pointerdown the consumer prevents arms no hold', async () => {
    const longPress = vi.fn();
    const pressStart = vi.fn();
    const wrapper = await mountButton({
      onLongPress: longPress,
      onPressStart: pressStart,
      onPointerdown: (event: PointerEvent) => event.preventDefault(),
    });
    wrapper.get('button').element.dispatchEvent(pointer('pointerdown'));
    vi.advanceTimersByTime(Delay.default * 2);
    expect(longPress).not.toHaveBeenCalled();
    expect(pressStart).not.toHaveBeenCalled();
  });

  it('a disabled button binds no hold', async () => {
    const longPress = vi.fn();
    const wrapper = await mountButton({ onLongPress: longPress }, { isDisabled: true });
    wrapper.get('button').element.dispatchEvent(pointer('pointerdown'));
    expect(vi.getTimerCount()).toBe(0);
    expect(longPress).not.toHaveBeenCalled();
  });

  it('a parent that prevents the bubbled pointerdown still lets the hold fire', async () => {
    const longPress = vi.fn();
    const keepFocus = (event: Event) => event.preventDefault();
    document.body.addEventListener('pointerdown', keepFocus);
    const wrapper = await mountButton({ onLongPress: longPress });
    try {
      wrapper.get('button').element.dispatchEvent(pointer('pointerdown'));
      vi.advanceTimersByTime(Delay.default);
      expect(longPress).toHaveBeenCalledTimes(1);
    } finally {
      document.body.removeEventListener('pointerdown', keepFocus);
    }
  });

  it('the click after a long press is swallowed', async () => {
    const longPress = vi.fn();
    const click = vi.fn();
    const wrapper = await mountButton({ onLongPress: longPress, onClick: click });
    wrapper.get('button').element.dispatchEvent(pointer('pointerdown'));
    vi.advanceTimersByTime(Delay.default);
    wrapper.get('button').element.dispatchEvent(pointer('pointerup'));
    wrapper.get('button').element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(longPress).toHaveBeenCalledTimes(1);
    expect(click).not.toHaveBeenCalled();
  });

  it('a `.once` listener arms the hold too', async () => {
    const longPress = vi.fn();
    const wrapper = await mountButton({ onLongPressOnce: longPress });
    wrapper.get('button').element.dispatchEvent(pointer('pointerdown'));
    vi.advanceTimersByTime(Delay.default);
    expect(longPress).toHaveBeenCalledTimes(1);
  });

  it('no listener, no swallowed click', async () => {
    const click = vi.fn();
    const wrapper = await mountButton({ onClick: click });
    wrapper.get('button').element.dispatchEvent(pointer('pointerdown'));
    vi.advanceTimersByTime(Delay.default);
    wrapper.get('button').element.dispatchEvent(pointer('pointerup'));
    wrapper.get('button').element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(click).toHaveBeenCalledTimes(1);
  });
});
