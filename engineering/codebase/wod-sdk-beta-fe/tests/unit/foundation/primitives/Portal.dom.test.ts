import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, ref, type VNode } from 'vue';
import { FocusScope, Portal } from '@src/foundation/primitives';
import { PersistentPortalAttribute } from '@src/foundation/primitives/portal/PersistentPortal';

async function render(content: () => VNode | Array<VNode | null>): Promise<void> {
  mount(defineComponent({ setup: () => content }), { attachTo: document.body });
  await nextTick();
  await nextTick();
}

const wrapperOf = (id: string): HTMLElement => document.getElementById(id)!.parentElement!;

describe('Portal', () => {
  it('names its wrapper and marks it persistent only on request', async () => {
    const isPersistent = ref(false);
    await render(() => h(Portal, { name: 'notice', isPersistent: isPersistent.value }, () => h('p', { id: 'panel' })));
    expect(wrapperOf('panel').dataset.portalName).toBe('notice');
    expect(wrapperOf('panel').hasAttribute(PersistentPortalAttribute)).toBe(false);
    isPersistent.value = true;
    await nextTick();
    expect(wrapperOf('panel').getAttribute(PersistentPortalAttribute)).toBe('');
  });

  it('is reachable while the modal it was rendered from is open, and inert under any other', async () => {
    const isOtherOpen = ref(false);
    await render(() => [
      h(FocusScope, { isTrapped: true, isModal: true }, () => [
        h('button', 'dialog'),
        h(Portal, () => h('p', { id: 'panel' })),
      ]),
      isOtherOpen.value ? h(FocusScope, { isTrapped: true, isModal: true }, () => h('button', 'other')) : null,
    ]);
    expect(wrapperOf('panel').hasAttribute('inert')).toBe(false);
    isOtherOpen.value = true;
    await nextTick();
    expect(wrapperOf('panel').hasAttribute('inert')).toBe(true);
    isOtherOpen.value = false;
    await nextTick();
    expect(wrapperOf('panel').hasAttribute('inert')).toBe(false);
  });

  it('renders into a given container', async () => {
    const container = document.createElement('section');
    document.body.append(container);
    await render(() => h(Portal, { container }, () => h('p', { id: 'panel' })));
    expect(wrapperOf('panel').parentElement).toBe(container);
  });
});
