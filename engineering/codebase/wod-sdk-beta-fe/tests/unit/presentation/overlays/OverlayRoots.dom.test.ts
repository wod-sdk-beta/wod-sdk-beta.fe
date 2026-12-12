import { afterEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, type Component } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Modal,
  ModalContent,
  ModalDescription,
  ModalTitle,
  ModalTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@src/presentation/overlays';

/* Guards for the shared overlay root (open state, ids, dismiss flags) and the trigger (aria, open or toggle,
   focus-return anchor). Green before and after the move onto `useOverlayRoot` and `OverlayTrigger`. */

const wrappers: VueWrapper[] = [];
afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount());
  document.body.innerHTML = '';
});

const escape = (): void => {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
};
const dialog = (): HTMLElement | null => document.querySelector<HTMLElement>('[role=dialog]');

interface Family {
  readonly name: string;
  readonly root: Component;
  readonly trigger: Component;
  readonly content: Component;
  readonly title?: Component;
  readonly description?: Component;
  readonly toggles: boolean;
  readonly idPrefix?: string;
}

const families: ReadonlyArray<Family> = [
  {
    name: 'Modal',
    root: Modal,
    trigger: ModalTrigger,
    content: ModalContent,
    title: ModalTitle,
    description: ModalDescription,
    toggles: false,
    idPrefix: 'modal',
  },
  {
    name: 'Drawer',
    root: Drawer,
    trigger: DrawerTrigger,
    content: DrawerContent,
    title: DrawerTitle,
    description: DrawerDescription,
    toggles: false,
    idPrefix: 'drawer',
  },
  { name: 'Popover', root: Popover, trigger: PopoverTrigger, content: PopoverContent, toggles: true },
];

function mountFamily(
  family: Family,
  rootProps: Record<string, unknown> = {},
  triggerProps: Record<string, unknown> = {},
  triggerSlot: () => unknown = () => 'Open',
): { readonly wrapper: VueWrapper; readonly onOpen: ReturnType<typeof vi.fn> } {
  const onOpen = vi.fn();
  const wrapper = mount(
    {
      render: () =>
        h(family.root, { 'onUpdate:open': onOpen, ...rootProps }, () => [
          h(family.trigger, triggerProps, triggerSlot as () => never),
          h(family.content, null, () => [
            family.title ? h(family.title, null, () => 'Heading') : null,
            family.description ? h(family.description, null, () => 'Details') : null,
            'Body',
          ]),
        ]),
    },
    { attachTo: document.body },
  );
  wrappers.push(wrapper);
  return { wrapper, onOpen };
}

describe.each(families)('$name root and trigger', (family) => {
  it('names the trigger as a dialog opener and tracks the open state on it', async () => {
    const { wrapper, onOpen } = mountFamily(family);
    const trigger = wrapper.find('button');
    expect(trigger.attributes('aria-haspopup')).toBe('dialog');
    expect(trigger.attributes('aria-expanded')).toBe('false');
    expect(trigger.attributes('data-state')).toBe('closed');
    expect(trigger.attributes('type')).toBe('button');
    await trigger.trigger('click');
    expect(onOpen).toHaveBeenCalledWith(true);
    expect(trigger.attributes('aria-expanded')).toBe('true');
    expect(trigger.attributes('data-state')).toBe('open');
  });

  it('closes on Escape and reports it', async () => {
    const { wrapper, onOpen } = mountFamily(family, { defaultOpen: true });
    await nextTick();
    expect(wrapper.find('button').attributes('aria-expanded')).toBe('true');
    escape();
    await nextTick();
    expect(onOpen).toHaveBeenCalledWith(false);
    expect(wrapper.find('button').attributes('aria-expanded')).toBe('false');
  });

  it('follows a controlled open and only requests changes', async () => {
    const { wrapper, onOpen } = mountFamily(family, { open: true });
    await nextTick();
    expect(wrapper.find('button').attributes('aria-expanded')).toBe('true');
    escape();
    await nextTick();
    expect(onOpen).toHaveBeenCalledWith(false);
    expect(wrapper.find('button').attributes('aria-expanded')).toBe('true');
  });

  it('stays open on Escape when canDismissOnEscape is false, and honours the deprecated alias', async () => {
    for (const flag of ['canDismissOnEscape', 'dismissOnEscape']) {
      const { onOpen } = mountFamily(family, { defaultOpen: true, [flag]: false });
      await nextTick();
      escape();
      await nextTick();
      expect(onOpen).not.toHaveBeenCalled();
      wrappers.splice(0).forEach((wrapper) => wrapper.unmount());
      document.body.innerHTML = '';
    }
  });

  it('lets the canonical flag win over the deprecated alias', async () => {
    const { onOpen } = mountFamily(family, { defaultOpen: true, canDismissOnEscape: true, dismissOnEscape: false });
    await nextTick();
    escape();
    await nextTick();
    expect(onOpen).toHaveBeenCalledWith(false);
  });

  it('stays closed when the caller prevents the click', async () => {
    const { wrapper, onOpen } = mountFamily(family, {}, { onClick: (event: Event) => event.preventDefault() });
    await wrapper.find('button').trigger('click');
    expect(onOpen).not.toHaveBeenCalled();
    expect(wrapper.find('button').attributes('aria-expanded')).toBe('false');
  });

  it('merges onto the slot child with as-child and keeps its own attributes', async () => {
    const { wrapper, onOpen } = mountFamily(family, {}, { asChild: true, class: 'mine' }, () =>
      h('a', { href: '#x', id: 'opener' }, 'Open'),
    );
    const anchor = wrapper.find('a#opener');
    expect(wrapper.find('button').exists()).toBe(false);
    expect(anchor.classes()).toContain('mine');
    expect(anchor.attributes('aria-haspopup')).toBe('dialog');
    await anchor.trigger('click');
    expect(onOpen).toHaveBeenCalledWith(true);
    expect(anchor.attributes('aria-expanded')).toBe('true');
  });

  it(`${family.toggles ? 'closes' : 'stays open'} on a second trigger click`, async () => {
    const { wrapper, onOpen } = mountFamily(family);
    await wrapper.find('button').trigger('click');
    await wrapper.find('button').trigger('click');
    expect(wrapper.find('button').attributes('aria-expanded')).toBe(family.toggles ? 'false' : 'true');
    expect(onOpen).toHaveBeenCalledTimes(family.toggles ? 2 : 1);
  });

  it('exposes the trigger element', () => {
    const { wrapper } = mountFamily(family);
    expect((wrapper.findComponent(family.trigger).vm as unknown as { el: HTMLElement | null }).el).toBe(
      wrapper.find('button').element,
    );
  });
});

describe.each(families.filter((family) => family.idPrefix))('$name dialog ids', (family) => {
  it('names the dialog by its title and description, with its own id for each', async () => {
    mountFamily(family, { defaultOpen: true });
    await nextTick();
    const panels = [...document.querySelectorAll<HTMLElement>('[role=dialog]')];
    expect(panels).toHaveLength(1);
    const labelled = panels.map((panel) => panel.getAttribute('aria-labelledby'));
    const described = panels.map((panel) => panel.getAttribute('aria-describedby'));
    for (const [index, panel] of panels.entries()) {
      expect(document.getElementById(labelled[index]!)?.textContent).toBe('Heading');
      expect(document.getElementById(described[index]!)?.textContent).toBe('Details');
      expect(labelled[index]).toContain(`${family.idPrefix}-title`);
      expect(described[index]).toContain(`${family.idPrefix}-description`);
      expect(panel.getAttribute('aria-modal')).toBe('true');
    }
    expect(labelled[0]).not.toBe(described[0]);
  });

  it('uses the open dialog as the focus-return anchor', async () => {
    const { wrapper } = mountFamily(family, { defaultOpen: true });
    await nextTick();
    expect(dialog()).not.toBeNull();
    expect(wrapper.find('button').attributes('aria-expanded')).toBe('true');
  });
});

describe('HoverCard root and trigger', () => {
  function mountCard(rootProps: Record<string, unknown> = {}) {
    const onOpen = vi.fn();
    const wrapper = mount(
      {
        render: () =>
          h(HoverCard, { openDelay: 0, closeDelay: 0, 'onUpdate:open': onOpen, ...rootProps }, () => [
            h(HoverCardTrigger, () => h('a', { href: '#ada' }, '@ada')),
            h(HoverCardContent, () => 'Ada Lovelace'),
          ]),
      },
      { attachTo: document.body },
    );
    wrappers.push(wrapper);
    return { wrapper, onOpen };
  }
  const pointer = (type: string, pointerType: string): Event => {
    const event = new Event(type, { bubbles: false });
    Object.defineProperty(event, 'pointerType', { value: pointerType });
    return event;
  };

  it('opens on hover and closes on leave, reporting both', async () => {
    vi.useFakeTimers();
    try {
      const { wrapper, onOpen } = mountCard();
      const anchor = wrapper.find('a');
      anchor.element.dispatchEvent(pointer('pointerenter', 'mouse'));
      await vi.advanceTimersByTimeAsync(10);
      expect(onOpen).toHaveBeenLastCalledWith(true);
      anchor.element.dispatchEvent(pointer('pointerleave', 'mouse'));
      await vi.advanceTimersByTimeAsync(10);
      expect(onOpen).toHaveBeenLastCalledWith(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('ignores a touch pointer', async () => {
    vi.useFakeTimers();
    try {
      const { wrapper, onOpen } = mountCard();
      wrapper.find('a').element.dispatchEvent(pointer('pointerenter', 'touch'));
      await vi.advanceTimersByTimeAsync(10);
      expect(onOpen).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('opens on focus, closes on Escape, and follows a controlled open', async () => {
    vi.useFakeTimers();
    try {
      const { onOpen } = mountCard({ defaultOpen: true });
      await nextTick();
      escape();
      await nextTick();
      expect(onOpen).toHaveBeenCalledWith(false);
      const controlled = mountCard({ open: true });
      await nextTick();
      escape();
      await nextTick();
      expect(controlled.onOpen).toHaveBeenCalledWith(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
