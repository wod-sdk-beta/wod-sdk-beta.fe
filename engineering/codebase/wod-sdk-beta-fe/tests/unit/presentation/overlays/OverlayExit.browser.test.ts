import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, ref, type Ref, type VNode } from 'vue';
import { cdp, server } from 'vitest/browser';
/* Brings the Playwright provider's typing of `cdp()` (its `send`) into the test's type graph. */
import type {} from '@vitest/browser-playwright';
import {
  Drawer,
  DrawerContent,
  DrawerTitle,
  Modal,
  ModalContent,
  ModalTitle,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@src/presentation/overlays';
import '@src/index.css';

let wrapper: VueWrapper | null = null;

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

function render(node: () => VNode): void {
  wrapper = mount(defineComponent({ setup: () => () => node() }), { attachTo: document.body });
}

function panel(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-surface]');
}

const Surfaces: Record<string, (isOpen: Ref<boolean>) => VNode> = {
  popover: (isOpen) =>
    h(Popover, { open: isOpen.value }, () => [
      h(PopoverTrigger, null, () => 'Filters'),
      h(PopoverContent, { 'data-surface': '', 'aria-label': 'Filters' }, () => h('button', 'Apply')),
    ]),
  modal: (isOpen) =>
    h(Modal, { open: isOpen.value }, () =>
      h(ModalContent, { 'data-surface': '' }, () => h(ModalTitle, null, () => 'Invite')),
    ),
  drawer: (isOpen) =>
    h(Drawer, { open: isOpen.value }, () =>
      h(DrawerContent, { 'data-surface': '' }, () => h(DrawerTitle, null, () => 'Filters')),
    ),
};

/** The longest animation or transition the panel plays now, in ms; 0 while it plays none. */
function playing(): number {
  const ends = panel()
    ?.getAnimations()
    .map((animation) => Number(animation.effect?.getComputedTiming().endTime));
  return Math.max(0, ...(ends ?? []));
}

/** The start of an animation is the start of its frame, which may lie this long before the change that caused it. */
const FrameMs = 20;

it.each(Object.keys(Surfaces))('keeps a %s mounted until its exit has played', async (kind) => {
  const isOpen = ref(false);
  render(() => Surfaces[kind]!(isOpen));
  isOpen.value = true;
  await expect.poll(playing, { interval: 5 }).toBeGreaterThan(0);
  await Promise.all(
    panel()!
      .getAnimations()
      .map((animation) => animation.finished),
  );

  isOpen.value = false;
  const closedAt = performance.now();
  await expect.poll(playing, { interval: 5 }).toBeGreaterThan(0);
  const exit = playing();
  await expect.poll(panel, { interval: 5 }).toBeNull();
  expect(exit).toBeGreaterThanOrEqual(100);
  expect(performance.now() - closedAt).toBeGreaterThanOrEqual(exit - FrameMs);
});

describe.skipIf(server.browser !== 'chromium')('for a reader who asked for reduced motion', () => {
  beforeAll(async () => {
    await cdp().send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
  });

  afterAll(async () => {
    await cdp().send('Emulation.setEmulatedMedia', { features: [] });
  });

  it.each(Object.keys(Surfaces))('takes a %s off the page without an exit', async (kind) => {
    const isOpen = ref(true);
    render(() => Surfaces[kind]!(isOpen));
    await expect.poll(panel).not.toBeNull();
    expect(playing()).toBeLessThan(1);

    isOpen.value = false;
    await expect.poll(panel, { interval: 5, timeout: 100 }).toBeNull();
    expect(document.body.style.overflow).toBe('');
    expect(document.querySelectorAll('[inert], .ui-backdrop-overlay')).toHaveLength(0);
  });
});
