import { afterEach, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { userEvent } from 'vitest/browser';
import { defineComponent, h, nextTick, shallowRef, useTemplateRef, type VNode } from 'vue';
import { DismissableLayer, FocusScope, Portal, useDismissableLayer } from '@src/foundation/primitives';

/* The real key and the real pointer: a trapped focus decides where Escape starts, hit testing where a press lands. */

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

const Hint = defineComponent({
  emits: ['close'],
  setup(_props, { emit }) {
    const node = useTemplateRef<HTMLElement>('node');
    useDismissableLayer({ node, isPassthrough: true, onEscape: () => emit('close') });
    return () =>
      h(Portal, () => h('button', { ref: 'node', style: { position: 'fixed', top: '200px', left: '20px' } }, 'hint'));
  },
});

function render(content: () => VNode): void {
  wrapper = mount(defineComponent({ setup: () => content }), { attachTo: document.body });
}

it('closes only the hint on Escape, then the dialog under it', async () => {
  const hasHint = shallowRef(true);
  const onDialogEscape = vi.fn();
  render(() =>
    h(FocusScope, { isTrapped: true, isModal: true }, () =>
      h(DismissableLayer, { onEscape: onDialogEscape }, () => [
        h('button', 'dialog action'),
        hasHint.value ? h(Hint, { onClose: () => (hasHint.value = false) }) : null,
      ]),
    ),
  );
  await nextTick();

  await userEvent.keyboard('{Escape}');
  await nextTick();
  expect(hasHint.value).toBe(false);
  expect(onDialogEscape).not.toHaveBeenCalled();

  await userEvent.keyboard('{Escape}');
  expect(onDialogEscape).toHaveBeenCalledOnce();
});

it('dismisses the panel under a hint on an outside press, and not on a press inside the hint', async () => {
  const onOutside = vi.fn();
  render(() =>
    h('div', [
      h('button', { style: { position: 'fixed', top: '100px', left: '20px' } }, 'page action'),
      h(DismissableLayer, { onOutsidePointerDown: onOutside }, () => [h('button', 'panel action'), h(Hint)]),
    ]),
  );
  await nextTick();
  const button = (text: string): HTMLElement =>
    [...document.querySelectorAll('button')].find((node) => node.textContent === text)!;

  await userEvent.click(button('hint'));
  expect(onOutside).not.toHaveBeenCalled();
  await userEvent.click(button('page action'));
  expect(onOutside).toHaveBeenCalledOnce();
});
