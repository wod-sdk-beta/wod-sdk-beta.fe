import { describe, expect, it, vi } from 'vitest';
import { h, type VNode } from 'vue';
import { mount } from '@vue/test-utils';
import {
  ActionSheet,
  ActionSheetAction,
  AlertModal,
  AlertModalAction,
  AlertModalContent,
  CommandPaletteModal,
  CommandPaletteModalContent,
  CommandPaletteModalInput,
  CommandPaletteModalItem,
  CommandPaletteModalList,
  TourPopover,
} from '@src/presentation/overlays';
import { settle } from '../../../support/Async';

/* A closing overlay stays on screen for its exit, where a second press must not run its action again. */

const Actions: Record<string, (onAction: () => unknown) => VNode> = {
  AlertModalAction: (onAction) =>
    h(AlertModal, { defaultOpen: true }, () =>
      h(AlertModalContent, { 'aria-label': 'Delete the draft' }, () =>
        h(AlertModalAction, { 'data-action': '', onSelect: onAction }, () => 'Delete'),
      ),
    ),
  ActionSheetAction: (onAction) =>
    h(ActionSheet, { defaultOpen: true, title: 'Draft' }, () =>
      h(ActionSheetAction, { 'data-action': '', onSelect: onAction }, () => 'Delete'),
    ),
  CommandPaletteModalItem: (onAction) =>
    h(CommandPaletteModal, { defaultOpen: true }, () =>
      h(CommandPaletteModalContent, null, () => [
        h(CommandPaletteModalInput),
        h(CommandPaletteModalList, null, () =>
          h(CommandPaletteModalItem, { value: 'Delete', 'data-action': '', onSelect: onAction }, () => 'Delete'),
        ),
      ]),
    ),
};

describe('an action pressed again while its overlay leaves', () => {
  it.each(Object.keys(Actions))('runs once: %s', async (name) => {
    const onAction = vi.fn();
    mount({ render: () => Actions[name]!(onAction) }, { attachTo: document.body });
    await settle();
    const action = document.querySelector<HTMLElement>('[data-action]')!;

    action.click();
    await settle();
    expect(action.isConnected).toBe(true);
    action.click();
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('hands a rejection of an AlertModalAction listener to the app error handler', async () => {
    const failure = new Error('offline');
    const errorHandler = vi.fn();
    mount(
      { render: () => Actions.AlertModalAction!(() => Promise.reject(failure)) },
      { attachTo: document.body, global: { config: { errorHandler } } },
    );
    await settle();
    document.querySelector<HTMLElement>('[data-action]')!.click();
    await settle();
    expect(errorHandler).toHaveBeenCalledTimes(1);
    expect(errorHandler.mock.calls[0]![0]).toBe(failure);
  });

  it.each([
    ['Done', 'complete'],
    ['Skip', 'skip'],
  ])('reports %s of a tour once', async (label, event) => {
    const wrapper = mount(TourPopover, {
      props: { defaultOpen: true, steps: [{ target: '#missing', title: 'Only step' }] },
      attachTo: document.body,
    });
    const button = (): HTMLButtonElement | undefined =>
      [...document.querySelectorAll('button')].find((node) => node.textContent?.trim() === label);
    await expect.poll(button).toBeDefined();

    button()!.click();
    await settle();
    button()!.click();
    expect(wrapper.emitted(event)).toHaveLength(1);
  });
});
