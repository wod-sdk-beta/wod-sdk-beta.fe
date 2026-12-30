import { describe, expect, it } from 'vitest';
import { h, nextTick, ref } from 'vue';
import { mount } from '@vue/test-utils';
import {
  AlertModal,
  AlertModalAction,
  AlertModalCancel,
  AlertModalContent,
  Drawer,
  DrawerContent,
  DrawerTrigger,
  Modal,
  ModalContent,
  ModalTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@src/presentation/overlays';

const BODY_MARKER = 'data-overlay-body';

/** Whether the overlay's portalled content is in the document. */
function contentIsOpen(): boolean {
  return document.body.querySelector(`[${BODY_MARKER}]`) !== null;
}

describe('overlays — open state', () => {
  // Vue reads an absent boolean prop as `false`: without an `undefined` default the root is controlled and never opens.
  it.each([
    ['Modal', Modal, ModalContent],
    ['Drawer', Drawer, DrawerContent],
    ['Popover', Popover, PopoverContent],
  ] as const)('%s opens through its uncontrolled path with no open prop passed', async (_name, Root, Content) => {
    const wrapper = mount({
      render: () => h(Root, { defaultOpen: true }, () => h(Content, null, () => h('p', { [BODY_MARKER]: '' }))),
    });
    await nextTick();

    expect(contentIsOpen()).toBe(true);
    wrapper.unmount();
  });

  // The content is asserted besides the emit: a root that ignores the prop coming back still emits.
  it.each([
    ['Modal', Modal, ModalTrigger, ModalContent],
    ['Drawer', Drawer, DrawerTrigger, DrawerContent],
    ['Popover', Popover, PopoverTrigger, PopoverContent],
  ] as const)('%s round-trips v-model:open', async (name, Root, Trigger, Content) => {
    const open = ref(false);
    const wrapper = mount({
      render: () =>
        h(
          Root,
          {
            open: open.value,
            'onUpdate:open': (next: boolean) => {
              open.value = next;
            },
          },
          () => [h(Trigger, null, () => 'open it'), h(Content, null, () => h('p', { [BODY_MARKER]: '' }))],
        ),
    });
    await nextTick();
    expect(contentIsOpen(), `${name} rendered its content while closed`).toBe(false);

    await wrapper.find('button').trigger('click');
    await nextTick();

    expect(open.value, `${name} did not write through update:open`).toBe(true);
    expect(contentIsOpen(), `${name} did not read the modelled open state back`).toBe(true);

    wrapper.unmount();
  });
});

describe('overlays — styling hooks', () => {
  it('marks the modal layer and blurred backdrop for component-only styling', async () => {
    const wrapper = mount({
      render: () =>
        h(Modal, { defaultOpen: true }, () =>
          h(ModalContent, { isBlurred: true }, () => h('p', { [BODY_MARKER]: '' })),
        ),
    });
    await nextTick();

    expect(document.body.querySelector('.ui-modal-layer')).not.toBeNull();
    expect(document.body.querySelector('.ui-modal-content')).not.toBeNull();
    expect(document.body.querySelector('.ui-backdrop-overlay-blurred')).not.toBeNull();

    wrapper.unmount();
  });
});

describe('AlertModal actions', () => {
  it('keeps the default backdrop when no backdrop prop is passed', async () => {
    const wrapper = mount({
      render: () => h(AlertModal, { defaultOpen: true }, () => h(AlertModalContent, null, () => 'Discard draft?')),
    });
    await nextTick();

    expect(document.body.querySelector('.ui-backdrop-overlay')).not.toBeNull();

    wrapper.unmount();
  });

  it('renders footer actions without close-glyph positioning', async () => {
    const wrapper = mount({
      render: () =>
        h(AlertModal, { defaultOpen: true }, () =>
          h(AlertModalContent, null, () => [
            h(AlertModalCancel, null, () => 'Keep editing'),
            h(AlertModalAction, null, () => 'Discard'),
          ]),
        ),
    });
    await nextTick();

    for (const button of document.body.querySelectorAll('button')) {
      expect(button.classList).not.toContain('absolute');
    }

    wrapper.unmount();
  });
});

describe('overlays — focus scope nesting', () => {
  // Both portal to the body, so two trapped scopes could pull focus from each other without end.
  it('mounts a Popover inside an open Modal without recursing', async () => {
    const wrapper = mount({
      render: () =>
        h(Modal, { defaultOpen: true }, () =>
          h(ModalContent, null, () =>
            h(Popover, { defaultOpen: true }, () => [
              h(PopoverTrigger, null, () => 'more'),
              h(PopoverContent, null, () => h('p', { [BODY_MARKER]: '' })),
            ]),
          ),
        ),
    });
    await nextTick();

    expect(contentIsOpen()).toBe(true);
    wrapper.unmount();
  });
});
