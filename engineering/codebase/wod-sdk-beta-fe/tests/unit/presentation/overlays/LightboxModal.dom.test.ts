import { describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { LightboxModal, type LightboxImage } from '@src/presentation/overlays';
import { settle } from '../../../support/Async';

const pixel = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
const photos: ReadonlyArray<LightboxImage> = [
  {
    src: `${pixel}#harbour`,
    alt: 'Harbour at dawn',
    caption: 'Dawn over the harbour',
    thumbnailSrc: `${pixel}#preview`,
  },
  { src: `${pixel}#market`, alt: 'Market street' },
  { src: `${pixel}#bridge`, alt: 'Old bridge' },
];

function mountLightbox(props: Record<string, unknown> = {}): VueWrapper {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
  const wrapper = mount(LightboxModal, {
    props: { images: photos, ...props },
    slots: {
      default: ({ openAt }: { openAt: (index: number) => void }) =>
        photos.map((photo, index) => h('button', { 'data-thumb': index, onClick: () => openAt(index) }, photo.alt)),
    },
    attachTo: document.body,
  });
  return wrapper;
}

function dialog(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[role=dialog]');
}

function shownAlt(): string | null | undefined {
  return dialog()?.querySelector('figure img')?.getAttribute('alt');
}

function stepButton(label: string): HTMLButtonElement {
  return dialog()!.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
}

async function press(key: string): Promise<void> {
  dialog()!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  await settle();
}

async function swipe(from: number, to: number, pointerType = 'touch'): Promise<void> {
  const figure = dialog()!.querySelector('figure')!;
  figure.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 3, pointerType, clientX: from }));
  figure.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 3, pointerType, clientX: to }));
  await settle();
}

describe('LightboxModal', () => {
  it('opens on a thumbnail, names the dialog and announces the image', async () => {
    const wrapper = mountLightbox();
    await wrapper.get('[data-thumb="1"]').trigger('click');
    await settle();
    const titleId = dialog()!.getAttribute('aria-labelledby')!;
    expect(document.getElementById(titleId)?.textContent?.trim()).toBe('Image viewer');
    expect(shownAlt()).toBe('Market street');
    expect(dialog()!.querySelector('[data-counter]')?.textContent?.trim()).toBe('2 of 3');
    expect(dialog()!.querySelector('[aria-live]')?.textContent?.trim()).toBe('2 of 3: Market street');
    expect(wrapper.emitted('update:open')).toEqual([[true]]);
    expect(wrapper.emitted('update:index')).toEqual([[1]]);

    const previews = Array.from(dialog()!.querySelectorAll<HTMLButtonElement>('[aria-label="Image previews"] button'));
    expect(previews.map((item) => item.getAttribute('aria-label'))).toEqual([
      'Show image 1',
      'Show image 2',
      'Show image 3',
    ]);
    expect(previews[0]!.querySelector('img')?.getAttribute('src')).toBe(photos[0]!.thumbnailSrc);
    expect(previews[1]!.querySelector('img')?.getAttribute('src')).toBe(photos[1]!.src);
    expect(previews.map((item) => item.tabIndex)).toEqual([-1, 0, -1]);
    expect(previews[1]!.getAttribute('aria-current')).toBe('true');
    previews[2]!.click();
    await settle();
    expect(shownAlt()).toBe('Old bridge');
    expect(previews.map((item) => item.tabIndex)).toEqual([-1, -1, 0]);
    expect(previews[2]!.getAttribute('aria-current')).toBe('true');
    expect(wrapper.emitted('update:index')).toEqual([[1], [2]]);
  });

  it('steps by buttons, arrows, Home and End, wrapping while looping', async () => {
    mountLightbox({ defaultOpen: true });
    await settle();
    expect(dialog()!.querySelector('figcaption')?.textContent).toBe('Dawn over the harbour');
    stepButton('Next image').click();
    await settle();
    expect(shownAlt()).toBe('Market street');
    await press('ArrowRight');
    expect(shownAlt()).toBe('Old bridge');
    await press('ArrowRight');
    expect(shownAlt()).toBe('Harbour at dawn');
    stepButton('Previous image').click();
    await settle();
    expect(shownAlt()).toBe('Old bridge');
    await press('Home');
    expect(shownAlt()).toBe('Harbour at dawn');
    await press('End');
    expect(shownAlt()).toBe('Old bridge');
  });

  it('holds at the ends without looping and steps on a touch swipe only', async () => {
    const wrapper = mountLightbox({ defaultOpen: true, canLoop: false });
    await settle();
    expect(stepButton('Previous image').disabled).toBe(true);
    await swipe(200, 100);
    expect(shownAlt()).toBe('Market street');
    await swipe(100, 220);
    expect(shownAlt()).toBe('Harbour at dawn');
    await swipe(200, 100, 'mouse');
    expect(shownAlt()).toBe('Harbour at dawn');
    await press('ArrowLeft');
    expect(wrapper.emitted('update:index')).toEqual([[1], [0]]);
  });

  it('mirrors the arrows and the swipe in a right-to-left layout', async () => {
    mountLightbox({ defaultOpen: true, canLoop: false, style: 'direction: rtl' });
    await settle();
    await press('ArrowLeft');
    expect(shownAlt()).toBe('Market street');
    await press('ArrowRight');
    expect(shownAlt()).toBe('Harbour at dawn');
    dialog()!.querySelector('figure')!.style.direction = 'rtl';
    await swipe(100, 200);
    expect(shownAlt()).toBe('Market street');
  });

  it('closes on Escape and drops the counter and steps for one image', async () => {
    const wrapper = mountLightbox({ defaultOpen: true, images: photos.slice(0, 1) });
    await settle();
    expect(dialog()!.querySelector('[data-counter]')).toBeNull();
    expect(dialog()!.querySelectorAll('figure button')).toHaveLength(0);
    expect(dialog()!.querySelector('[aria-label="Image previews"]')).toBeNull();
    expect(dialog()!.querySelector('[aria-live]')?.textContent?.trim()).toBe('Harbour at dawn');
    await press('Escape');
    expect(wrapper.emitted('update:open')).toEqual([[false]]);
  });
});
