import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { page, userEvent } from 'vitest/browser';
import { Modal, ModalClose, ModalContent, ModalTitle } from '@src/presentation/overlays';
import '@src/index.css';

/* A click outside the card, hit-tested by a real browser: the elements that centre the card must not swallow it. */

let wrapper: VueWrapper | null = null;
let changes: Array<boolean> = [];

beforeAll(async () => {
  await page.viewport(1000, 700);
});

afterAll(async () => {
  await page.viewport(414, 896);
});

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  changes = [];
  document.body.innerHTML = '';
});

/** Mounts an open modal and returns its card, at rest. */
async function openCard(): Promise<HTMLElement> {
  wrapper = mount(Modal, {
    props: { open: true, 'onUpdate:open': (open: boolean) => changes.push(open) },
    slots: {
      default: () =>
        h(ModalContent, null, () => [
          h(ModalTitle, null, () => 'Rename'),
          h('input', { 'data-field': '', value: 'Quarterly report', style: 'width: 100%' }),
        ]),
    },
    attachTo: document.body,
  });
  await expect.poll(() => document.querySelector('.ui-modal-layer')?.getAttribute('data-state')).toBe('open');
  for (const animation of document.getAnimations()) animation.finish();
  return document.querySelector<HTMLElement>('[role=dialog]')!;
}

const Root = page.elementLocator(document.documentElement);

describe('a click outside the modal card', () => {
  it('closes it beside the card, as above it', async () => {
    const box = (await openCard()).getBoundingClientRect();
    await userEvent.click(Root, { position: { x: box.left / 2, y: box.top + box.height / 2 }, force: true });
    expect(changes).toEqual([false]);
    await userEvent.click(Root, { position: { x: 500, y: box.top / 2 }, force: true });
    expect(changes).toEqual([false, false]);
  });

  it('keeps it open when the press began inside, as in a text selection', async () => {
    const box = (await openCard()).getBoundingClientRect();
    const field = document.querySelector<HTMLElement>('[data-field]')!.getBoundingClientRect();
    await userEvent.dragAndDrop(Root, Root, {
      sourcePosition: { x: field.left + 20, y: field.top + field.height / 2 },
      targetPosition: { x: box.left / 2, y: field.top + field.height / 2 },
      force: true,
    });
    await userEvent.dragAndDrop(Root, Root, {
      sourcePosition: { x: field.left + 20, y: field.top + field.height / 2 },
      targetPosition: { x: 500, y: box.top / 2 },
      force: true,
    });
    expect(changes).toEqual([]);
  });
});

it.each(['ltr', 'rtl'])('keeps the close button clear of the title in a %s page', async (direction) => {
  const host = document.body.appendChild(document.createElement('div'));
  document.body.dir = direction;
  try {
    wrapper = mount(Modal, {
      props: { open: true },
      slots: {
        default: () => h(ModalContent, null, () => [h(ModalTitle, null, () => h('span', 'Rename')), h(ModalClose)]),
      },
      attachTo: host,
    });
    await expect.poll(() => document.querySelector('[role=dialog]')).not.toBeNull();
    const title = document.querySelector('[role=dialog] h2 span')!.getBoundingClientRect();
    const close = document.querySelector('[role=dialog] button')!.getBoundingClientRect();
    expect(close.left >= title.right || close.right <= title.left).toBe(true);
  } finally {
    document.body.removeAttribute('dir');
  }
});
