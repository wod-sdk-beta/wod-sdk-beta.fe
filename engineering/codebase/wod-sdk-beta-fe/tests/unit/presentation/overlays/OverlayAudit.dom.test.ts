import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref, type Component } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { LocaleProvider } from '@src/foundation/i18n';
import {
  CommandPaletteModal,
  CommandPaletteModalContent,
  CommandPaletteModalInput,
  CommandPaletteModalList,
  ConfirmPopover,
  Tooltip,
  TypedConfirmModal,
} from '@src/presentation/overlays';
import { settle } from '../../../support/Async';

/* What a pending confirm holds back, the name of the command palette input, and the attributes of a tooltip body. */

beforeEach(() => {
  // happy-dom lays nothing out, so FocusScope would treat every control as hidden and focus nothing.
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

const escape = (): void => {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
};

/** A pointer press on the page behind the open layer: the outside click a popover dismisses on. */
const outsidePress = (): void => {
  document.body.dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }));
};

function button(text: string): HTMLButtonElement {
  const found = [...document.querySelectorAll<HTMLButtonElement>('button')].find(
    (node) => node.textContent?.trim() === text,
  );
  if (!found) throw new Error(`No button labelled ${text}`);
  return found;
}

describe('a pending confirm', () => {
  it('ConfirmPopover keeps Escape and outside click off while pending', async () => {
    let resolve!: () => void;
    const onConfirm = vi.fn(() => new Promise<void>((accept) => (resolve = accept)));
    const wrapper = mount(ConfirmPopover, {
      props: { title: 'Delete this code?', onConfirm },
      slots: { default: () => h('button', { type: 'button', 'data-trigger': '' }, 'Delete') },
      attachTo: document.body,
    });
    const panel = (): HTMLElement | null => document.querySelector<HTMLElement>('[role=dialog]');

    // Idle, an outside press closes it: the press is a real dismissal path, so the pending case below is not vacuous.
    await wrapper.get('[data-trigger]').trigger('click');
    await settle();
    expect(panel()).not.toBeNull();
    outsidePress();
    await settle();
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);

    await wrapper.get('[data-trigger]').trigger('click');
    await settle();
    button('Confirm').click();
    await settle();
    expect(panel()?.getAttribute('aria-busy')).toBe('true');
    const requests = wrapper.emitted('update:open')?.length ?? 0;

    escape();
    outsidePress();
    await settle();
    expect(panel()).not.toBeNull();
    expect(wrapper.emitted('update:open')).toHaveLength(requests);
    expect(onConfirm).toHaveBeenCalledTimes(1);

    resolve();
    await settle();
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
  });

  it('TypedConfirmModal keeps Escape off while pending', async () => {
    let resolve!: () => void;
    const onConfirm = vi.fn(() => new Promise<void>((accept) => (resolve = accept)));
    const wrapper = mount(TypedConfirmModal, {
      props: { title: 'Reconcile prod-local?', expected: 'prod-local', defaultOpen: true, onConfirm },
      attachTo: document.body,
    });
    await settle();
    const dialog = (): HTMLElement | null => document.querySelector<HTMLElement>('[role=alertdialog]');
    const field = dialog()!.querySelector<HTMLInputElement>('input')!;

    // Idle, Escape closes it: the key is a real dismissal path, so the pending case below is not vacuous.
    escape();
    await settle();
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
    await wrapper.setProps({ open: true });
    await settle();

    field.value = 'prod-local';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    field.form!.requestSubmit();
    await settle();
    expect(dialog()!.getAttribute('aria-busy')).toBe('true');
    const requests = wrapper.emitted('update:open')?.length ?? 0;

    escape();
    await settle();
    expect(dialog()).not.toBeNull();
    expect(wrapper.emitted('update:open')).toHaveLength(requests);

    resolve();
    await settle();
  });
});

describe('the command palette input name', () => {
  function mountPalette(inputAttrs: Record<string, unknown> = {}): VueWrapper {
    return mount(
      defineComponent({
        render: () =>
          h(CommandPaletteModal, { defaultOpen: true }, () =>
            h(CommandPaletteModalContent, null, () => [
              h(CommandPaletteModalInput, inputAttrs),
              h(CommandPaletteModalList, null, () => 'Items'),
            ]),
          ),
      }),
      { attachTo: document.body },
    );
  }

  const input = (): HTMLInputElement => document.querySelector<HTMLInputElement>('input[role=combobox]')!;

  it('the command palette input is named Search commands by default', async () => {
    mountPalette();
    await settle();
    expect(input().getAttribute('aria-label')).toBe('Search commands');
  });

  it('a caller aria-label wins', async () => {
    mountPalette({ 'aria-label': 'Find an action' });
    await settle();
    expect(input().getAttribute('aria-label')).toBe('Find an action');
  });
});

describe('a pending confirm in a sheet', () => {
  it('TypedConfirmModal keeps a sheet drag closed while pending', async () => {
    let resolve!: () => void;
    const onConfirm = vi.fn(() => new Promise<void>((accept) => (resolve = accept)));
    const wrapper = mount(TypedConfirmModal, {
      props: { title: 'Reconcile prod-local?', expected: 'prod-local', defaultOpen: true, onConfirm },
      attrs: { canDragToDismiss: true },
      attachTo: document.body,
    });
    await settle();
    const dialog = (): HTMLElement | null => document.querySelector<HTMLElement>('[role=alertdialog]');
    const dragDown = async (): Promise<void> => {
      const handle = dialog()!.querySelector('[data-sheet-handle]')!;
      const press = (type: string, clientY: number): boolean =>
        handle.dispatchEvent(
          new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, button: 0, clientX: 180, clientY }),
        );
      press('pointerdown', 10);
      press('pointermove', 310);
      press('pointerup', 310);
      await settle();
    };

    // Idle, a long drag down closes it: the drag is a real dismissal path, so the pending case below is not vacuous.
    await dragDown();
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
    await wrapper.setProps({ open: true });
    await settle();

    const field = dialog()!.querySelector<HTMLInputElement>('input')!;
    field.value = 'prod-local';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    field.form!.requestSubmit();
    await settle();
    expect(dialog()!.getAttribute('aria-busy')).toBe('true');
    const requests = wrapper.emitted('update:open')?.length ?? 0;

    await dragDown();
    expect(dialog()).not.toBeNull();
    expect(wrapper.emitted('update:open')).toHaveLength(requests);

    resolve();
    await settle();
  });
});

describe('the command palette input name and the locale', () => {
  it('the command palette input name follows a LocaleProvider override of CommandPaletteModalInput.label', async () => {
    mount(
      defineComponent({
        render: () =>
          h(LocaleProvider, { messages: { 'CommandPaletteModalInput.label': 'Chercher une commande' } }, () =>
            h(CommandPaletteModal, { defaultOpen: true }, () =>
              h(CommandPaletteModalContent, null, () => [
                h(CommandPaletteModalInput),
                h(CommandPaletteModalList, null, () => 'Items'),
              ]),
            ),
          ),
      }),
      { attachTo: document.body },
    );
    await settle();
    expect(document.querySelector('input[role=combobox]')?.getAttribute('aria-label')).toBe('Chercher une commande');
  });
});

describe('Tooltip attributes that change', () => {
  it('Tooltip body follows a caller class, id and data attribute that change after mount', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const klass = ref('tip-first');
    const id = ref('tip-first-id');
    const data = ref('first');
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(
            Tooltip as Component,
            {
              content: 'Filter options',
              openDelayMs: 0,
              closeDelayMs: 0,
              class: klass.value,
              id: id.value,
              'data-testid': data.value,
            },
            () => h('button', 'Filter'),
          ),
      }),
      { attachTo: document.body },
    );
    const trigger = wrapper.get('button');
    await trigger.trigger('pointerenter');
    await vi.advanceTimersByTimeAsync(10);
    const body = (): HTMLElement => document.querySelector<HTMLElement>('[role=tooltip]')!;
    expect(body().id).toBe('tip-first-id');
    expect(body().classList.contains('tip-first')).toBe(true);
    // The class joins the body's own, and nothing lands on the trigger.
    expect(body().classList.contains('bg-popover')).toBe(true);
    expect(trigger.attributes('data-testid')).toBeUndefined();
    expect(trigger.classes()).not.toContain('tip-first');

    klass.value = 'tip-second';
    id.value = 'tip-second-id';
    data.value = 'second';
    await nextTick();
    expect(body().id).toBe('tip-second-id');
    expect(body().classList.contains('tip-second')).toBe(true);
    expect(body().classList.contains('tip-first')).toBe(false);
    expect(body().getAttribute('data-testid')).toBe('second');
    expect(trigger.attributes('aria-describedby')).toBe('tip-second-id');
  });
});
