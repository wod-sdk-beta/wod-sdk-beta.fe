import { afterEach, describe, expect, it, vi } from 'vitest';
import UndoBar from '@src/presentation/feedback/undoBar/UndoBar.vue';
import { attach, resetToasts, settle, useFakeClock } from './ToastHarness';

/* The undo bar: its budget (focus on its action holds it, a new duration restarts it), its countdown and its action. */

afterEach(resetToasts);

const undoBar = (durationMs = 100) => {
  useFakeClock();
  return attach(UndoBar, { props: { open: true, message: 'Removed', durationMs, onUndo: () => undefined } });
};
const wait = async (ms: number) => {
  await vi.advanceTimersByTimeAsync(ms);
  await settle();
};

describe('undo bar lifetime', () => {
  it('preserves an undo opportunity while its action has keyboard focus, including mouse leave', async () => {
    const wrapper = undoBar();
    await settle();
    const panel = document.querySelector('[role="status"]')!;
    const button = panel.querySelector('button')!;
    button.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    panel.dispatchEvent(new MouseEvent('mouseleave'));
    await wait(200);
    expect(wrapper.emitted('update:open')).toBeUndefined();
    button.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    await wait(110);
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
  });

  it('restarts the undo budget when duration changes while open', async () => {
    const wrapper = undoBar(100);
    await settle();
    await wait(80);
    await wrapper.setProps({ durationMs: 200 });
    await wait(100);
    expect(wrapper.emitted('update:open')).toBeUndefined();
    await wait(110);
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
  });
});

describe('undo bar countdown', () => {
  const countdown = async () => {
    vi.useFakeTimers({ toFake: ['Date', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame'] });
    const wrapper = attach(UndoBar, {
      props: { open: true, message: 'Removed', durationMs: 1000, showCountdown: true },
    });
    await settle();
    const panel = document.querySelector<HTMLElement>('[role="status"]')!;
    const left = () => Number.parseFloat(panel.querySelector<HTMLElement>('[style]')!.style.width);
    return { wrapper, panel, left };
  };

  it('drains with the time left, holds under the pointer and closes the bar at zero', async () => {
    const { wrapper, panel, left } = await countdown();
    expect(left()).toBe(100);
    await wait(500);
    expect(left()).toBeGreaterThan(45);
    expect(left()).toBeLessThan(55);

    panel.dispatchEvent(new MouseEvent('mouseenter'));
    await settle();
    const held = left();
    await wait(2000);
    expect(left()).toBe(held);
    expect(wrapper.emitted('update:open')).toBeUndefined();

    panel.dispatchEvent(new MouseEvent('mouseleave'));
    await wait(700);
    expect(wrapper.emitted('update:open')).toEqual([[false]]);
  });

  it('stops with the bar', async () => {
    const { wrapper } = await countdown();
    await wait(100);
    wrapper.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('undo bar action', () => {
  it('undoes once, though the bar stays pressable while it slides out', async () => {
    const wrapper = undoBar(5000);
    await settle();
    const button = document.querySelector<HTMLButtonElement>('[role="status"] button')!;
    await vi.advanceTimersByTimeAsync(5);
    button.click();
    await wrapper.setProps({ open: false });
    expect(button.isConnected).toBe(true);
    button.click();
    expect(wrapper.emitted('undo')).toHaveLength(1);
    expect(wrapper.emitted('update:open')).toEqual([[false]]);
  });

  it('passes the caller attributes to the panel its class lands on', async () => {
    attach(UndoBar, { props: { open: true, message: 'Removed' }, attrs: { class: 'w-80', 'data-testid': 'undo' } });
    await settle();
    const panel = document.querySelector('[role="status"]')!;
    expect(panel.classList.contains('w-80')).toBe(true);
    expect(panel.getAttribute('data-testid')).toBe('undo');
  });
});
