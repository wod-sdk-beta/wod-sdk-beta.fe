import { afterEach, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, ref, type VNode } from 'vue';
import { userEvent } from 'vitest/browser';
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Modal,
  ModalContent,
  ModalTitle,
  Tooltip,
} from '@src/presentation/overlays';
import '@src/index.css';
import { nativeTab } from '../../../BrowserKeyboard';

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

const tip = (): HTMLElement | null => document.querySelector<HTMLElement>('[role=tooltip]');
const card = (): HTMLElement | null => document.querySelector<HTMLElement>('[data-card]');
const control = (name: string): HTMLElement =>
  [...document.querySelectorAll<HTMLElement>('button, a')].find((node) => node.textContent === name)!;

/** Mounts an open modal around `content` and returns its open state. */
function mountInModal(content: () => VNode) {
  const isOpen = ref(true);
  wrapper = mount(
    {
      render: () =>
        h(Modal, { open: isOpen.value, 'onUpdate:open': (next: boolean) => (isOpen.value = next) }, () =>
          h(ModalContent, null, () => [
            h(ModalTitle, null, () => 'Settings'),
            h('button', { type: 'button' }, 'Back'),
            content(),
          ]),
        ),
    },
    { attachTo: document.body },
  );
  return isOpen;
}

const hoverCard = (content: () => VNode): VNode =>
  h(HoverCard, { openDelayMs: 0, closeDelayMs: 0 }, () => [
    h(HoverCardTrigger, () => h('a', { href: '#ada' }, '@ada')),
    h(HoverCardContent, { 'data-card': '' }, content),
  ]);

/** Tabs to a control from the one the dialog focuses: a scripted focus after a mouse press is not `:focus-visible`. */
async function focusControl(name: string): Promise<void> {
  await expect.poll(() => document.activeElement?.textContent).toBe('Back');
  await nativeTab();
  expect(document.activeElement).toBe(control(name));
}

it('closes a tooltip on the first Escape inside a modal, and the modal on the next', async () => {
  const isOpen = mountInModal(() =>
    h(Tooltip, { content: 'Saves the draft', openDelayMs: 0 }, () => h('button', { type: 'button' }, 'Save')),
  );
  await focusControl('Save');
  await expect.poll(tip).not.toBeNull();

  await userEvent.keyboard('{Escape}');
  await expect.poll(tip).toBeNull();
  expect(isOpen.value).toBe(true);

  await userEvent.keyboard('{Escape}');
  await expect.poll(() => isOpen.value).toBe(false);
});

it('closes a hover card on the first Escape inside a modal, and the modal on the next', async () => {
  const isOpen = mountInModal(() => hoverCard(() => h('p', 'First programmer')));
  await focusControl('@ada');
  await expect.poll(card).not.toBeNull();

  await userEvent.keyboard('{Escape}');
  await expect.poll(card).toBeNull();
  expect(isOpen.value).toBe(true);

  await userEvent.keyboard('{Escape}');
  await expect.poll(() => isOpen.value).toBe(false);
});

it('draws a hover card above the modal it opens in, where it takes a click without closing the modal', async () => {
  const onFollow = vi.fn();
  const isOpen = mountInModal(() => hoverCard(() => h('button', { type: 'button', onClick: onFollow }, 'Follow')));
  await focusControl('@ada');
  await expect.poll(card).not.toBeNull();

  const hit = (): Element | null => {
    const box = control('Follow').getBoundingClientRect();
    return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  };
  await expect.poll(hit).toBe(control('Follow'));
  await userEvent.click(control('Follow'));

  expect(onFollow).toHaveBeenCalledTimes(1);
  expect(isOpen.value).toBe(true);
});

it('plays the hover card exit before the panel leaves', async () => {
  const isOpen = ref(true);
  wrapper = mount(
    {
      render: () =>
        h(HoverCard, { open: isOpen.value }, () => [
          h(HoverCardTrigger, () => h('a', { href: '#ada' }, '@ada')),
          h(HoverCardContent, { 'data-card': '' }, () => 'First programmer'),
        ]),
    },
    { attachTo: document.body },
  );
  await expect.poll(card).not.toBeNull();
  const played: Array<string> = [];
  card()!.addEventListener('animationend', (event) => played.push((event as AnimationEvent).animationName));

  isOpen.value = false;
  await expect.poll(card).toBeNull();
  expect(played).toContain('pop-out');
});
