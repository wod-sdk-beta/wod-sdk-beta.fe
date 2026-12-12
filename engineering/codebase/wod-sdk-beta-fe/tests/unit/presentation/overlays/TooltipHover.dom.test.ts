import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { Tooltip } from '@src/presentation/overlays';

let wrapper: VueWrapper | null = null;
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
  vi.useRealTimers();
});

const enter = (el: Element): boolean => el.dispatchEvent(new Event('pointerenter'));
const leave = (el: Element): boolean => el.dispatchEvent(new Event('pointerleave'));
const tip = (): HTMLElement | null => document.querySelector<HTMLElement>('[role=tooltip]');

async function open(): Promise<HTMLElement> {
  wrapper = mount(
    { render: () => h(Tooltip, { content: 'Tip', fadeDuration: 0 }, () => h('button', 'Trigger')) },
    { attachTo: document.body },
  );
  const trigger = document.body.querySelector('button')!;
  enter(trigger);
  await vi.advanceTimersByTimeAsync(400);
  expect(tip()).not.toBeNull();
  return trigger;
}

describe('Tooltip hoverable content (WCAG 1.4.13)', () => {
  it('stays open while the pointer crosses from the trigger onto the tip', async () => {
    const trigger = await open();
    leave(trigger);
    await vi.advanceTimersByTimeAsync(50);
    enter(tip()!);
    await vi.advanceTimersByTimeAsync(500);
    await nextTick();
    expect(tip()).not.toBeNull();
  });

  it('closes a short grace period after the pointer leaves the tip', async () => {
    const trigger = await open();
    leave(trigger);
    enter(tip()!);
    await vi.advanceTimersByTimeAsync(300);
    leave(tip()!);
    await vi.advanceTimersByTimeAsync(40);
    expect(tip()).not.toBeNull();
    await vi.advanceTimersByTimeAsync(120);
    await nextTick();
    expect(tip()).toBeNull();
  });

  it('closes after the grace period when the pointer just leaves the trigger', async () => {
    const trigger = await open();
    leave(trigger);
    await vi.advanceTimersByTimeAsync(150);
    await nextTick();
    expect(tip()).toBeNull();
  });
});

describe('Tooltip hover channel after the tip unmounts without a pointerleave', () => {
  /** A controlled tooltip whose parent applies every `update:open` unless `accept` is false. */
  function controlled(fadeDuration: number) {
    const isOpen = ref(false);
    const text = ref('Tip');
    const accept = { value: true };
    wrapper = mount(
      {
        render: () =>
          h(
            Tooltip,
            {
              content: text.value,
              fadeDuration,
              open: isOpen.value,
              'onUpdate:open': (next: boolean) => {
                if (accept.value) isOpen.value = next;
              },
            },
            () => h('button', 'Trigger'),
          ),
      },
      { attachTo: document.body },
    );
    return { isOpen, text, accept, trigger: document.body.querySelector('button')! };
  }

  it('closes after the pointer leaves the trigger once a controlled `open` went false under the pointer', async () => {
    const { isOpen, trigger } = controlled(0);
    enter(trigger);
    await vi.advanceTimersByTimeAsync(400);
    expect(tip()).not.toBeNull();
    leave(trigger);
    enter(tip()!);

    isOpen.value = false;
    await nextTick();
    expect(tip()).toBeNull();

    enter(trigger);
    await vi.advanceTimersByTimeAsync(400);
    expect(tip()).not.toBeNull();
    leave(trigger);
    await vi.advanceTimersByTimeAsync(150);
    await nextTick();
    expect(tip()).toBeNull();
  });

  it('closes after the pointer leaves the trigger once `content` was cleared under the pointer', async () => {
    const { text, trigger } = controlled(0);
    enter(trigger);
    await vi.advanceTimersByTimeAsync(400);
    leave(trigger);
    enter(tip()!);

    text.value = '';
    await nextTick();
    expect(tip()).toBeNull();
    text.value = 'Tip';
    await nextTick();
    expect(tip()).not.toBeNull();

    enter(trigger);
    leave(trigger);
    await vi.advanceTimersByTimeAsync(150);
    await nextTick();
    expect(tip()).toBeNull();
  });

  it('forgets a hover on a fading tip that a controlled parent then refused to reopen', async () => {
    const { isOpen, accept, trigger } = controlled(200);
    enter(trigger);
    await vi.advanceTimersByTimeAsync(400);
    leave(trigger);
    enter(tip()!);

    isOpen.value = false;
    await nextTick();
    expect(tip()).not.toBeNull();
    accept.value = false;
    enter(tip()!);
    await vi.advanceTimersByTimeAsync(250);
    await nextTick();
    expect(tip()).toBeNull();

    await vi.advanceTimersByTimeAsync(400);
    accept.value = true;
    enter(trigger);
    await vi.advanceTimersByTimeAsync(400);
    expect(tip()).not.toBeNull();
    leave(trigger);
    await vi.advanceTimersByTimeAsync(450);
    await nextTick();
    expect(tip()).toBeNull();
  });
});
