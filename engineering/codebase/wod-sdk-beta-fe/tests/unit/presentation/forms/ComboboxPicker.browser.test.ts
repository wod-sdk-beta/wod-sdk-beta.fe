import { afterEach, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type Component } from 'vue';
import { ComboboxPicker } from '@src/presentation/forms/comboboxPicker';
import { Modal, ModalContent, ModalTitle } from '@src/presentation/overlays';
import '@src/index.css';

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

const picker = (): ReturnType<typeof h> =>
  h(ComboboxPicker as Component, { options: [{ value: 'a', label: 'Alpha' }], 'aria-label': 'Letter' });

const box = (): HTMLInputElement => document.querySelector<HTMLInputElement>('input[role=combobox]')!;
const panel = (): HTMLElement | null => document.querySelector<HTMLElement>('[role=listbox]');

/** The longest animation the panel plays now, in ms; 0 while it plays none. */
const playing = (): number =>
  Math.max(
    0,
    ...(panel()?.getAnimations() ?? []).map((animation) => Number(animation.effect?.getComputedTiming().endTime)),
  );

/** The start of an animation is the start of its frame, which may lie this long before the change that caused it. */
const FrameMs = 20;

it('keeps its panel mounted until the exit has played', async () => {
  wrapper = mount({ render: picker }, { attachTo: document.body });
  box().focus();
  await expect.poll(playing, { interval: 5 }).toBeGreaterThan(0);
  await Promise.all(
    panel()!
      .getAnimations()
      .map((animation) => animation.finished),
  );

  box().dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
  const closedAt = performance.now();
  await expect.poll(panel, { interval: 5 }).toBeNull();
  expect(performance.now() - closedAt).toBeGreaterThanOrEqual(150 - FrameMs);
});

it('lies above a modal it opens in', async () => {
  wrapper = mount(
    {
      render: () =>
        h(Modal, { open: true }, () => h(ModalContent, null, () => [h(ModalTitle, () => 'Edit'), picker()])),
    },
    { attachTo: document.body },
  );
  await expect.poll(box).not.toBeNull();
  box().focus();
  await expect.poll(panel).not.toBeNull();
  await expect.poll(playing).toBe(0);
  const row = document.querySelector<HTMLElement>('[role=option]')!.getBoundingClientRect();
  const top = document.elementFromPoint(row.x + row.width / 2, row.y + row.height / 2);
  expect(top?.closest('[role=listbox]')).toBe(panel());
});
