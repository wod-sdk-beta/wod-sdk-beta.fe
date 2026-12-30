import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { page, userEvent } from 'vitest/browser';
import { Modal, ModalContent, ModalTitle } from '@src/presentation/overlays';
import { ToastHost, toastHost, UndoBar } from '@src/presentation/feedback';
import '@src/index.css';

/* A notice fired from a dialog stays usable over it. Real hit testing: `inert` changes no synthetic event. */

let wrapper: VueWrapper | null = null;

beforeAll(async () => {
  await page.viewport(1000, 700);
});

afterAll(async () => {
  await page.viewport(414, 896);
});

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  toastHost.dismissAll();
  document.body.innerHTML = '';
});

/** Mounts `notices` beside an open modal; returns the spy the modal reports its open state to. */
async function openModalWith(notices: () => ReturnType<typeof h>): Promise<ReturnType<typeof vi.fn>> {
  const changes = vi.fn();
  wrapper = mount(
    {
      render: () => [
        notices(),
        h(
          Modal,
          { open: true, 'onUpdate:open': changes },
          { default: () => h(ModalContent, null, () => [h(ModalTitle, null, () => 'Rename')]) },
        ),
      ],
    },
    { attachTo: document.body },
  );
  await expect.poll(() => document.querySelector('.ui-modal-layer')?.getAttribute('data-state')).toBe('open');
  return changes;
}

/** Ends the entry motion, then clicks where the control is painted, whatever the browser finds there. */
async function clickPainted(target: HTMLElement): Promise<void> {
  for (const animation of document.getAnimations()) animation.finish();
  await userEvent.click(target, { force: true });
}

const buttonByText = (text: string) =>
  [...document.querySelectorAll('button')].find((node) => node.textContent?.trim() === text);

describe('notices over an open modal', () => {
  it('keeps a toast action and its close button usable, and the modal open', async () => {
    const onAction = vi.fn();
    const onDismiss = vi.fn();
    const changes = await openModalWith(() => h(ToastHost));
    toastHost.toast({
      title: 'Saved',
      durationMs: Infinity,
      action: h('button', { type: 'button', onClick: onAction }, 'Undo save'),
      onDismiss,
    });
    await expect.poll(() => buttonByText('Undo save')).toBeTruthy();

    expect(buttonByText('Undo save')!.closest('[inert]')).toBeNull();
    await clickPainted(buttonByText('Undo save')!);
    expect(onAction).toHaveBeenCalledOnce();
    buttonByText('Undo save')!.focus();
    expect(document.activeElement).toBe(buttonByText('Undo save'));

    await clickPainted(document.querySelector<HTMLElement>('button[aria-label="Dismiss"]')!);
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(changes).not.toHaveBeenCalled();
  });

  it('keeps the undo bar action usable, and the modal open', async () => {
    const onUndo = vi.fn();
    const changes = await openModalWith(() => h(UndoBar, { open: true, message: 'Removed', onUndo }));
    await expect.poll(() => buttonByText('Undo')).toBeTruthy();

    expect(buttonByText('Undo')!.closest('[inert]')).toBeNull();
    await clickPainted(buttonByText('Undo')!);
    expect(onUndo).toHaveBeenCalledOnce();
    expect(changes).not.toHaveBeenCalled();
  });
});
