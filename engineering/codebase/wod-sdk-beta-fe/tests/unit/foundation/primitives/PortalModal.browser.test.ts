import { afterEach, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { userEvent } from 'vitest/browser';
import { defineComponent, h, nextTick, shallowRef, type VNode } from 'vue';
import { FocusScope, Portal } from '@src/foundation/primitives';

/* Real hit testing and real focus: `inert` changes neither under a synthetic event. */

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

function byText(text: string): HTMLButtonElement {
  const found = [...document.querySelectorAll('button')].find((node) => node.textContent === text);
  if (!found) throw new Error(`Missing test control: ${text}`);
  return found;
}

/** Clicks where the control is painted, whatever the browser finds there. */
async function clickAt(text: string): Promise<void> {
  await userEvent.click(byText(text), { force: true });
}

/** Renders a dialog's full-window layer; a click on the layer itself is an outside click. */
function dialog(onOutsideClick: () => void, content: () => Array<VNode>): VNode {
  return h(
    'div',
    {
      style: { position: 'fixed', inset: 0, zIndex: 70 },
      onClick: (event: MouseEvent) => event.target === event.currentTarget && onOutsideClick(),
    },
    h(FocusScope, { isTrapped: true, isModal: true, canLoop: true }, content),
  );
}

/** Renders a body-level panel above the dialog. */
function panel(left: number, text: string, onClick: () => void, isPersistent = false): VNode {
  return h(Portal, { isPersistent }, () =>
    h(
      'button',
      { style: { position: 'fixed', top: '200px', left: `${left}px`, zIndex: 90, width: '90px' }, onClick },
      text,
    ),
  );
}

async function render(setup: () => () => VNode | Array<VNode | null>): Promise<void> {
  wrapper = mount(defineComponent({ setup }), { attachTo: document.body });
  await nextTick();
  await nextTick();
}

it('keeps a portalled panel without a focus scope usable inside its modal', async () => {
  const onPanel = vi.fn();
  const onOutside = vi.fn();
  await render(() => () => dialog(onOutside, () => [h('button', 'dialog action'), panel(20, 'panel action', onPanel)]));

  expect(byText('panel action').closest('[inert]')).toBeNull();
  await clickAt('panel action');
  expect(onPanel).toHaveBeenCalledOnce();
  expect(onOutside).not.toHaveBeenCalled();
  byText('panel action').focus();
  expect(document.activeElement).toBe(byText('panel action'));
});

it('keeps a persistent portal clickable and focusable over a modal that does not own it', async () => {
  const onNotice = vi.fn();
  const onPage = vi.fn();
  const onOutside = vi.fn();
  await render(() => () => [
    panel(20, 'notice action', onNotice, true),
    panel(150, 'page action', onPage),
    dialog(onOutside, () => [h('button', 'dialog action')]),
  ]);

  await clickAt('notice action');
  expect(onNotice).toHaveBeenCalledOnce();
  expect(onOutside).not.toHaveBeenCalled();
  byText('notice action').focus();
  expect(document.activeElement).toBe(byText('notice action'));

  await clickAt('page action');
  expect(onPage).not.toHaveBeenCalled();
  expect(onOutside).toHaveBeenCalledOnce();
});

it('moves focus into a modal opened from a persistent portal, and back to it on close', async () => {
  const isOpen = shallowRef(false);
  await render(() => () => [
    panel(20, 'notice action', () => (isOpen.value = true), true),
    isOpen.value ? dialog(vi.fn(), () => [h('button', 'dialog action')]) : null,
  ]);

  // Pressed by key: a click takes the focus from a button in WebKit, and the close has nothing to hand it back to.
  byText('notice action').focus();
  await userEvent.keyboard('{Enter}');
  await expect.poll(() => document.activeElement).toBe(byText('dialog action'));
  isOpen.value = false;
  await expect.poll(() => document.activeElement).toBe(byText('notice action'));
});
