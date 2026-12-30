import { describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { AlertModal, AlertModalContent, Modal, ModalContent, OverlaySize } from '@src/presentation/overlays';

async function panelClass(contentProps: Record<string, unknown>): Promise<string> {
  mount(Modal, {
    props: { open: true },
    slots: { default: () => h(ModalContent, contentProps, () => 'Body') },
    attachTo: document.body,
  });
  await nextTick();
  return document.querySelector('.ui-modal-content')!.className;
}

describe('modal size', () => {
  it('defaults to the 32rem step', async () => {
    expect(await panelClass({})).toContain('max-w-lg');
  });

  it.each([
    [OverlaySize.Sm, 'max-w-sm'],
    [OverlaySize.Md, 'max-w-lg'],
    [OverlaySize.Lg, 'max-w-2xl'],
    [OverlaySize.Xl, 'max-w-4xl'],
    [OverlaySize.Full, 'max-w-none'],
  ])('maps %s to %s', async (size, expected) => {
    const className = await panelClass({ size });
    expect(className).toContain(expected);
    /* One step for the card; the phone layout's own `max-sm:` width is not a step. */
    expect(className.split(/\s+/).filter((name) => name.startsWith('max-w-'))).toHaveLength(1);
  });

  it('lets a max-w class override the step', async () => {
    const className = await panelClass({ size: 'sm', class: 'max-w-3xl' });
    expect(className).toContain('max-w-3xl');
    expect(className).not.toContain('max-w-sm');
  });

  it('forwards the step through AlertModalContent', async () => {
    mount(AlertModal, {
      props: { open: true },
      slots: { default: () => h(AlertModalContent, { size: 'xl' }, () => 'Body') },
      attachTo: document.body,
    });
    await nextTick();
    expect(document.querySelector('.ui-modal-content')!.className).toContain('max-w-4xl');
  });
});
