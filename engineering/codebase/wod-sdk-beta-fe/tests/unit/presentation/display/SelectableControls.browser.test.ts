import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { userEvent } from 'vitest/browser';
import { NotificationCenterGroupItem } from '@src/presentation/display/notificationCenterGroup';
import { TabsGroup, TabsGroupList, TabsGroupTab } from '@src/presentation/display/tabsGroup';
import { nativeTab } from '../../../BrowserKeyboard';
import '@src/index.css';

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

const find = (selector: string): HTMLElement => document.querySelector<HTMLElement>(selector)!;

describe('a controlled TabsGroup whose owner declines', () => {
  /** Mounts tabs that stay on "a" whatever is asked of them. */
  function mountDeclined(): () => ReadonlyArray<unknown> {
    const asked: Array<string> = [];
    wrapper = mount(TabsGroup, {
      props: { modelValue: 'a', 'onUpdate:modelValue': (value: string) => asked.push(value) },
      slots: {
        default: () =>
          h(TabsGroupList, () => ['a', 'b', 'c'].map((value) => h(TabsGroupTab, { value }, () => `Tab ${value}`))),
      },
      attachTo: document.body,
    });
    return () => asked;
  }

  const tab = (index: number): HTMLElement => document.querySelectorAll<HTMLElement>('[role=tab]')[index]!;

  it('is asked once per press, on the focused tab too', async () => {
    const asked = mountDeclined();
    await userEvent.click(tab(1));
    expect(asked()).toEqual(['b']);
    await userEvent.click(tab(1));
    expect(asked()).toEqual(['b', 'b']);
    await userEvent.click(tab(2));
    expect(asked()).toEqual(['b', 'b', 'c']);
  });

  it('is asked once per key, also after a press', async () => {
    const asked = mountDeclined();
    await userEvent.click(tab(0));
    await userEvent.keyboard('{ArrowRight}');
    expect(asked()).toEqual(['b']);
    await userEvent.keyboard('{Enter}');
    expect(asked()).toEqual(['b', 'b']);
    await userEvent.click(tab(1));
    expect(asked()).toEqual(['b', 'b', 'b']);
  });
});

describe('a selectable notification row', () => {
  const onSelect = vi.fn();
  const onAccept = vi.fn();
  const onClose = vi.fn();
  const onLink = vi.fn((event: MouseEvent) => event.preventDefault());

  function mountRow(): void {
    for (const spy of [onSelect, onAccept, onClose, onLink]) spy.mockClear();
    wrapper = mount(NotificationCenterGroupItem, {
      props: { title: 'Invite', isUnread: true, onSelect, onClose, 'data-row': '' } as Record<string, unknown>,
      slots: {
        description: () => ['Ada shared ', h('a', { href: '#plan', onClick: onLink }, 'the plan')],
        actions: () => h('button', { type: 'button', 'data-accept': '', onClick: onAccept }, 'Accept'),
      },
      attachTo: document.body,
    });
  }

  it('is selected from anywhere on it, once each', async () => {
    mountRow();
    const row = find('[data-row]');
    const { width, height } = row.getBoundingClientRect();
    await userEvent.click(row, { position: { x: width - 4, y: height - 4 } });
    expect(onSelect).toHaveBeenCalledTimes(1);
    await userEvent.click(find('.truncate'));
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it('is selected by Enter and by Space, once each', async () => {
    mountRow();
    await nativeTab();
    await userEvent.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledTimes(1);
    await userEvent.keyboard(' ');
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it('leaves the controls inside it to themselves', async () => {
    mountRow();
    await userEvent.click(find('[data-accept]'));
    await userEvent.click(find('a'));
    await userEvent.click(find('[aria-label="Dismiss notification"]'));
    for (const spy of [onAccept, onLink, onClose]) expect(spy).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('takes focus as one box around the whole row, before the controls inside it', async () => {
    mountRow();
    const row = find('[data-row]');
    await nativeTab();
    const action = document.activeElement as HTMLElement;
    const box = (node: Element): ReadonlyArray<number> => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return [x, y, width, height];
    };
    expect(box(action)).toEqual(box(row));
    expect(getComputedStyle(action).borderRadius).toBe(getComputedStyle(row).borderRadius);
    expect(getComputedStyle(action).boxShadow).not.toBe('none');
    expect(getComputedStyle(action).cursor).toBe('pointer');
    await nativeTab();
    expect(document.activeElement).toBe(find('a'));
  });
});
