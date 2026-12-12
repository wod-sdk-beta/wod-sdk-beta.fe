import { afterEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import {
  AlertModal,
  AlertModalContent,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
  Modal,
  ModalContent,
  ModalDescription,
  ModalTitle,
  ModalTrigger,
} from '@src/presentation/overlays';

const wrappers: VueWrapper[] = [];
afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount());
  document.body.innerHTML = '';
});

const escape = (): void => {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
};
const settle = async (): Promise<void> => {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 300));
  await nextTick();
};
const dialog = (): HTMLElement | null => document.querySelector<HTMLElement>('[role=dialog], [role=alertdialog]');

describe('AlertModal escape flag', () => {
  function mountAlert(props: Record<string, unknown>): { readonly onOpen: ReturnType<typeof vi.fn> } {
    const onOpen = vi.fn();
    wrappers.push(
      mount(
        {
          render: () =>
            h(AlertModal, { defaultOpen: true, 'onUpdate:open': onOpen, ...props }, () =>
              h(AlertModalContent, null, () => 'Sure?'),
            ),
        },
        { attachTo: document.body },
      ),
    );
    return { onOpen };
  }

  it('stays open on Escape when canDismissOnEscape is false', async () => {
    const { onOpen } = mountAlert({ canDismissOnEscape: false });
    await nextTick();
    escape();
    await nextTick();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('keeps the deprecated dismissOnEscape alias working', async () => {
    const { onOpen } = mountAlert({ dismissOnEscape: false });
    await nextTick();
    escape();
    await nextTick();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('closes on Escape by default', async () => {
    const { onOpen } = mountAlert({});
    await nextTick();
    escape();
    await nextTick();
    expect(onOpen).toHaveBeenCalledWith(false);
  });
});

describe('focus returns to the trigger', () => {
  it.each([
    ['Modal', Modal, ModalTrigger, ModalContent],
    ['Drawer', Drawer, DrawerTrigger, DrawerContent],
  ] as const)('%s hands focus back to a trigger that never held it', async (_name, Root, Trigger, Content) => {
    wrappers.push(
      mount(
        { render: () => h(Root, null, () => [h(Trigger, null, () => 'Open'), h(Content, null, () => 'Body')]) },
        { attachTo: document.body },
      ),
    );
    const trigger = [...document.body.querySelectorAll('button')].find((button) => button.textContent === 'Open')!;
    /* `click()` does not focus the button, as a click in Safari does not: focus is on the body at open. */
    trigger.click();
    await settle();
    expect(dialog()).not.toBeNull();
    expect(document.activeElement).not.toBe(trigger);

    escape();
    await settle();
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});

describe('dialog name and description ids', () => {
  it.each([
    ['Modal', Modal, ModalContent, ModalTitle, ModalDescription],
    ['Drawer', Drawer, DrawerContent, DrawerTitle, DrawerDescription],
  ] as const)(
    '%s names the dialog only by parts that are mounted',
    async (_name, Root, Content, Title, Description) => {
      wrappers.push(
        mount(
          { render: () => h(Root, { defaultOpen: true }, () => h(Content, null, () => 'Bare body')) },
          { attachTo: document.body },
        ),
      );
      await nextTick();
      expect(dialog()!.hasAttribute('aria-labelledby')).toBe(false);
      expect(dialog()!.hasAttribute('aria-describedby')).toBe(false);

      wrappers.push(
        mount(
          {
            render: () =>
              h(Root, { defaultOpen: true }, () =>
                h(Content, null, () => [h(Title, null, () => 'Title'), h(Description, null, () => 'About')]),
              ),
          },
          { attachTo: document.body },
        ),
      );
      await nextTick();
      await nextTick();
      const named = [...document.querySelectorAll<HTMLElement>('[role=dialog]')].find((el) =>
        el.hasAttribute('aria-labelledby'),
      )!;
      expect(document.getElementById(named.getAttribute('aria-labelledby')!)?.textContent).toBe('Title');
      expect(document.getElementById(named.getAttribute('aria-describedby')!)?.textContent).toBe('About');
    },
  );
});
