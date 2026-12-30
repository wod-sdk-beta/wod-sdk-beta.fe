import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, nextTick, onErrorCaptured } from 'vue';
import { LocaleProvider } from '@src/foundation/i18n';
import { ResultExtensions } from '@src/foundation/results';
import { ConfirmPopover } from '@src/presentation/overlays';
import { settle } from '../../../support/Async';

beforeEach(() => {
  // happy-dom lays nothing out, so FocusScope would treat the buttons as hidden and focus nothing.
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

function panel(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[role=dialog]');
}

function button(text: string): HTMLButtonElement {
  const found = [...document.querySelectorAll<HTMLButtonElement>('button')].find(
    (node) => node.textContent?.trim() === text,
  );
  if (!found) throw new Error(`No button labelled ${text}`);
  return found;
}

function mountConfirm(props: Record<string, unknown> = {}, errorHandler?: (error: unknown) => void): VueWrapper {
  return mount(ConfirmPopover, {
    props: { title: 'Delete this code?', description: 'Scans stop working.', ...props },
    slots: { default: () => h('button', { type: 'button', 'data-trigger': '' }, 'Delete') },
    attachTo: document.body,
    global: { config: { errorHandler } },
  });
}

async function open(wrapper: VueWrapper): Promise<void> {
  await wrapper.get('[data-trigger]').trigger('click');
  await settle();
}

describe('ConfirmPopover', () => {
  it('opens from its trigger, names the panel and focuses the safe choice', async () => {
    const wrapper = mountConfirm({ tone: 'danger', confirmLabel: 'Delete code' });
    const trigger = wrapper.get('[data-trigger]');
    expect(trigger.attributes('aria-haspopup')).toBe('dialog');
    await open(wrapper);
    const dialog = panel()!;
    expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)?.textContent).toBe('Delete this code?');
    expect(document.getElementById(dialog.getAttribute('aria-describedby')!)?.textContent?.trim()).toBe(
      'Scans stop working.',
    );
    expect(document.activeElement).toBe(button('Cancel'));
    expect(wrapper.emitted('update:open')).toEqual([[true]]);
  });

  it('runs the action once when the button is pressed again during the exit', async () => {
    const onConfirm = vi.fn();
    const wrapper = mountConfirm({ onConfirm });
    await open(wrapper);
    const confirm = button('Confirm');
    confirm.click();
    await nextTick();
    expect(confirm.isConnected).toBe(true);
    confirm.click();
    await settle();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('reports a cancel for the Cancel button and for Escape', async () => {
    const wrapper = mountConfirm();
    await open(wrapper);
    button('Cancel').click();
    await settle();
    expect(wrapper.emitted('cancel')).toHaveLength(1);
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
    await open(wrapper);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await settle();
    expect(wrapper.emitted('cancel')).toHaveLength(2);
  });

  it('runs a synchronous confirm once and closes without a cancel', async () => {
    const onConfirm = vi.fn();
    const wrapper = mountConfirm({ onConfirm });
    await open(wrapper);
    button('Confirm').click();
    await settle();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
    expect(wrapper.emitted('cancel')).toBeUndefined();
  });

  it('stays open and busy while a confirm promise runs, then closes when it resolves', async () => {
    let resolve!: () => void;
    const onConfirm = vi.fn(() => new Promise<void>((accept) => (resolve = accept)));
    const wrapper = mountConfirm({ onConfirm });
    await open(wrapper);
    button('Confirm').click();
    await settle();
    expect(panel()?.getAttribute('aria-busy')).toBe('true');
    expect(button('Cancel').disabled || button('Cancel').getAttribute('aria-disabled') === 'true').toBe(true);
    button('Confirm').click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await settle();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([true]);
    resolve();
    await settle();
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
    expect(wrapper.emitted('cancel')).toBeUndefined();
  });

  it('stays open and gives a rejected confirm to its error listener alone', async () => {
    const failure = new Error('network');
    const onError = vi.fn();
    const errorHandler = vi.fn();
    const wrapper = mountConfirm({ onConfirm: () => Promise.reject(failure), onError }, errorHandler);
    await open(wrapper);
    button('Confirm').click();
    await settle();
    expect(onError).toHaveBeenCalledExactlyOnceWith(failure);
    expect(errorHandler).not.toHaveBeenCalled();
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([true]);
    expect(panel()?.getAttribute('aria-busy')).toBeNull();
  });

  it('hands a rejection nobody listens for to the app error handler, and stays usable', async () => {
    const failure = new Error('network');
    const errorHandler = vi.fn();
    const onConfirm = vi.fn(() => Promise.reject(failure));
    const wrapper = mountConfirm({ onConfirm }, errorHandler);
    await open(wrapper);
    for (let round = 1; round <= 2; round += 1) {
      button('Confirm').click();
      await settle();
      expect(onConfirm).toHaveBeenCalledTimes(round);
      expect(errorHandler).toHaveBeenCalledTimes(round);
      expect(panel()?.getAttribute('aria-busy')).toBeNull();
    }
    expect(errorHandler.mock.calls[0]![0]).toBe(failure);
    button('Cancel').click();
    await settle();
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
  });

  it('lets an ancestor capture a throw nobody listens for', async () => {
    const failure = new Error('bug');
    const captured = vi.fn<(error: unknown) => boolean>(() => false);
    const onConfirm = (): never => {
      throw failure;
    };
    const wrapper = mount(
      defineComponent({
        setup() {
          onErrorCaptured(captured);
          return () =>
            h(ConfirmPopover, { title: 'Sure?', onConfirm }, () =>
              h('button', { type: 'button', 'data-trigger': '' }, 'Delete'),
            );
        },
      }),
      { attachTo: document.body },
    );
    await open(wrapper);
    button('Confirm').click();
    await settle();
    expect(captured).toHaveBeenCalledTimes(1);
    expect(captured.mock.calls[0]![0]).toBe(failure);
    expect(panel()).not.toBeNull();
  });

  it('stays open and reports the failure when a confirm settles to a failed Result', async () => {
    const failure = { type: 'conflict', message: 'The code is in use.' };
    const onConfirm = vi
      .fn()
      .mockResolvedValueOnce(ResultExtensions.fail(failure))
      .mockReturnValueOnce(ResultExtensions.fail(failure))
      .mockResolvedValueOnce(ResultExtensions.ok(null));
    const wrapper = mountConfirm({ onConfirm });
    await open(wrapper);
    for (let round = 0; round < 2; round += 1) {
      button('Confirm').click();
      await settle();
    }
    expect(wrapper.emitted('error')).toEqual([[failure], [failure]]);
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([true]);
    expect(panel()?.getAttribute('aria-busy')).toBeNull();

    button('Confirm').click();
    await settle();
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
  });

  it('does not open while disabled and only requests an open while controlled', async () => {
    const disabled = mountConfirm({ isDisabled: true });
    await disabled.get('[data-trigger]').trigger('click');
    await settle();
    expect(panel()).toBeNull();
    expect(disabled.emitted('update:open')).toBeUndefined();
    disabled.unmount();
    const controlled = mountConfirm({ open: false });
    await controlled.get('[data-trigger]').trigger('click');
    await settle();
    expect(controlled.emitted('update:open')).toEqual([[true]]);
    expect(panel()).toBeNull();
  });

  it('localizes its default button text', async () => {
    mount(
      defineComponent({
        render: () =>
          h(
            LocaleProvider,
            { messages: { 'ConfirmPopover.confirmLabel': 'Ja', 'ConfirmPopover.cancelLabel': 'Nein' } },
            () =>
              h(ConfirmPopover, { title: 'Sicher?', defaultOpen: true }, () =>
                h('button', { type: 'button' }, 'Löschen'),
              ),
          ),
      }),
      { attachTo: document.body },
    );
    await settle();
    expect(button('Ja')).toBeTruthy();
    expect(button('Nein')).toBeTruthy();
  });
});
