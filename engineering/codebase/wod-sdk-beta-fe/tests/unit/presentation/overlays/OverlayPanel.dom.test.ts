import { beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, shallowRef, type Component, type VNode } from 'vue';
import { mount } from '@vue/test-utils';
import {
  AlertModal,
  AlertModalContent,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerTitle,
  Modal,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalTitle,
} from '@src/presentation/overlays';
import { settle } from '../../../support/Async';

/* What `ModalContent` and `DrawerContent` share: the name, the outside press, the footer. */

interface Family {
  readonly name: string;
  readonly root: Component;
  readonly content: Component;
  readonly title: Component;
  readonly description: Component;
  readonly footer: Component;

  /** The element that takes a click outside the panel. */
  readonly outside: string;
}

const families: ReadonlyArray<Family> = [
  {
    name: 'Modal',
    root: Modal,
    content: ModalContent,
    title: ModalTitle,
    description: ModalDescription,
    footer: ModalFooter,
    outside: '.ui-modal-layer',
  },
  {
    name: 'Drawer',
    root: Drawer,
    content: DrawerContent,
    title: DrawerTitle,
    description: DrawerDescription,
    footer: DrawerFooter,
    outside: '[data-drawer-outside]',
  },
];

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

const dialog = (): HTMLElement => document.querySelector<HTMLElement>('[role=dialog]')!;

async function open(family: Family, content: () => ReadonlyArray<VNode>, root: Record<string, unknown> = {}) {
  const onOpen = vi.fn<(open: boolean) => void>();
  mount(
    {
      render: () =>
        h(family.root, { defaultOpen: true, 'onUpdate:open': onOpen, ...root }, () => h(family.content, null, content)),
    },
    { attachTo: document.body },
  );
  await settle();
  return { onOpen };
}

describe.each(families)('$name panel', (family) => {
  it('is named and described by parts that carry their own id', async () => {
    const titleId = shallowRef('invite-title');
    await open(family, () => [
      h(family.title, { id: titleId.value }, () => 'Invite'),
      h(family.description, { id: 'invite-about' }, () => 'They get an email.'),
    ]);
    expect(dialog().getAttribute('aria-labelledby')).toBe('invite-title');
    expect(dialog().getAttribute('aria-describedby')).toBe('invite-about');

    titleId.value = 'invite-again';
    await nextTick();
    await nextTick();
    expect(dialog().getAttribute('aria-labelledby')).toBe('invite-again');
  });

  it('closes on a click outside it, and not when the press began inside', async () => {
    const { onOpen } = await open(family, () => [h('input', { 'data-field': '' })]);
    const outside = document.querySelector<HTMLElement>(family.outside)!;
    const press = (target: Element): boolean =>
      target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));

    /* Selecting text past the panel's edge: the browser sends the click to the closest shared ancestor. */
    press(document.querySelector('[data-field]')!);
    outside.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onOpen).not.toHaveBeenCalled();

    press(outside);
    outside.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onOpen).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('stays open on a click outside it when the root says so', async () => {
    const { onOpen } = await open(family, () => [h('p', 'Body')], { canDismissOnOutsideClick: false });
    document.querySelector<HTMLElement>(family.outside)!.click();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('keeps a start slot apart from the footer actions', async () => {
    await open(family, () => [
      h(family.footer, null, {
        start: () => h('button', { 'data-start': '' }, 'Delete'),
        default: () => h('button', { 'data-action': '' }, 'Save'),
      }),
    ]);
    const start = document.querySelector('[data-start]')!.parentElement!;
    const footer = document.querySelector('[data-action]')!.parentElement!;
    expect(start.parentElement).toBe(footer);
    expect(footer.firstElementChild).toBe(start);
    expect(start.className).toContain('sm:me-auto');
  });

  it('draws no start box without the slot', async () => {
    await open(family, () => [h(family.footer, { 'data-footer': '' }, () => h('button', 'Save'))]);
    expect(document.querySelector('[data-footer]')!.children).toHaveLength(1);
  });
});

describe('AlertModalContent', () => {
  it('exposes the panel element', async () => {
    const content = shallowRef<{ el: HTMLElement | null } | null>(null);
    mount(
      {
        render: () =>
          h(AlertModal, { defaultOpen: true }, () => h(AlertModalContent, { ref: content }, () => 'Discard draft?')),
      },
      { attachTo: document.body },
    );
    await settle();
    expect(content.value?.el).toBe(document.querySelector('[role=alertdialog]'));
  });
});
