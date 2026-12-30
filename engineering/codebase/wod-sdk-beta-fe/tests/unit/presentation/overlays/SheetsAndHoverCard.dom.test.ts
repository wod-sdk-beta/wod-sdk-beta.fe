import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { Tone } from '@src/foundation/styles';
import {
  ActionSheet,
  ActionSheetAction,
  ActionSheetCancel,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@src/presentation/overlays';
import { settle } from '../../../support/Async';

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

function dialog(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[role=dialog]');
}

describe('ActionSheet', () => {
  function mountSheet(onDelete = vi.fn(), attrs: Record<string, unknown> = {}): VueWrapper {
    const wrapper = mount(ActionSheet, {
      props: { defaultOpen: true, title: 'Photo', description: 'Choose what to do' },
      attrs,
      slots: {
        default: () => [
          h(ActionSheetAction, null, () => 'Share'),
          h(ActionSheetAction, { tone: Tone.Danger, onSelect: onDelete }, () => 'Delete'),
          h(ActionSheetCancel),
        ],
      },
      attachTo: document.body,
    });
    return wrapper;
  }

  function row(text: string): HTMLButtonElement {
    return [...document.querySelectorAll<HTMLButtonElement>('[role=dialog] button')].find(
      (node) => node.textContent?.trim() === text,
    )!;
  }

  it('names the sheet by its title and closes after a picked action', async () => {
    const onDelete = vi.fn();
    const wrapper = mountSheet(onDelete);
    await settle();
    const title = document.getElementById(dialog()!.getAttribute('aria-labelledby')!);
    expect(title?.textContent).toContain('Photo');
    expect(row('Delete').className).toContain('text-destructive');
    row('Delete').click();
    await settle();
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('update:open')).toEqual([[false]]);
  });

  it('cancels without picking and carries its own label to the dialog', async () => {
    const onDelete = vi.fn();
    const wrapper = mountSheet(onDelete, { 'aria-label': 'Photo actions', 'data-testid': 'sheet' });
    await settle();
    expect(dialog()!.getAttribute('aria-label')).toBe('Photo actions');
    expect(dialog()!.dataset.testid).toBe('sheet');
    row('Cancel').click();
    await settle();
    expect(onDelete).not.toHaveBeenCalled();
    expect(wrapper.emitted('update:open')).toEqual([[false]]);
  });
});

describe('HoverCard', () => {
  function mountCard(): VueWrapper {
    const wrapper = mount(HoverCard, {
      props: { openDelayMs: 300, closeDelayMs: 200 },
      slots: {
        default: () => [
          h(HoverCardTrigger, () => h('a', { href: '#ada' }, '@ada')),
          h(HoverCardContent, () => 'Ada Lovelace — first programmer'),
        ],
      },
      attachTo: document.body,
    });
    return wrapper;
  }

  function pointer(type: string): PointerEvent {
    return new PointerEvent(type, { bubbles: true, pointerType: 'mouse' });
  }

  function card(): string {
    return document.body.textContent ?? '';
  }

  it('opens after the open delay and waits out the close delay', async () => {
    vi.useFakeTimers();
    const wrapper = mountCard();
    const trigger = wrapper.get('a').element;
    trigger.dispatchEvent(pointer('pointerenter'));
    await vi.advanceTimersByTimeAsync(299);
    expect(wrapper.emitted('update:open')).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(wrapper.emitted('update:open')).toEqual([[true]]);
    expect(card()).toContain('first programmer');

    // Coming back inside the close delay keeps the card up: it never reports a close.
    trigger.dispatchEvent(pointer('pointerleave'));
    await vi.advanceTimersByTimeAsync(150);
    trigger.dispatchEvent(pointer('pointerenter'));
    await vi.advanceTimersByTimeAsync(400);
    expect(wrapper.emitted('update:open')).toEqual([[true]]);
    trigger.dispatchEvent(pointer('pointerleave'));
    await vi.advanceTimersByTimeAsync(200);
    expect(wrapper.emitted('update:open')).toEqual([[true], [false]]);
  });
});
