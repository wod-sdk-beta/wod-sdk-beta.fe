import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, ref } from 'vue';
import { LocaleProvider } from '@src/foundation/i18n';
import { FormControlProvider } from '@src/foundation/primitives';
import {
  SortableGroup,
  SortableGroupHandle,
  SortableGroupItem,
  SortableGroupMoveButton,
  StepDirection,
} from '@src/presentation/forms';
import { settle } from '../../../support/Async';

const parts = () => [
  h(SortableGroupHandle, null, () => '↕'),
  h(SortableGroupMoveButton, { direction: StepDirection.Previous }),
  h(SortableGroupMoveButton, { direction: StepDirection.Next }),
];
const list = () => h(SortableGroup, null, () => [0, 1, 2].map((index) => h(SortableGroupItem, { index }, parts)));

async function render(messages: Record<string, string> = {}): Promise<{ group: VueWrapper; host: VueWrapper }> {
  const host = mount({ render: () => h(LocaleProvider, { messages }, list) });
  await settle();
  return { host, group: host.getComponent(SortableGroup) as unknown as VueWrapper };
}

describe('SortableGroup', () => {
  it('moves an item with the arrow keys of its handle, and none past an end', async () => {
    const { group } = await render();
    const handles = group.findAll('[aria-roledescription]');
    await handles[0]!.trigger('keydown', { key: 'ArrowUp' });
    await handles[2]!.trigger('keydown', { key: 'ArrowDown' });
    await handles[1]!.trigger('keydown', { key: 'ArrowRight' });
    expect(group.emitted('reorder')).toBeUndefined();
    await handles[1]!.trigger('keydown', { key: 'ArrowUp' });
    await handles[1]!.trigger('keydown', { key: 'ArrowDown' });
    expect(group.emitted('reorder')).toEqual([
      [1, 0],
      [1, 2],
    ]);
  });

  it('drags an item by its handle only', async () => {
    const { group } = await render();
    const items = group.findAll('[data-sortable-item]');
    await items[0]!.trigger('dragstart');
    await items[2]!.trigger('drop');
    expect(group.emitted('reorder')).toBeUndefined();
    await items[0]!.get('[aria-roledescription]').trigger('pointerdown');
    expect(items[0]!.attributes('draggable')).toBe('true');
    await items[0]!.trigger('dragstart');
    await items[2]!.trigger('dragenter');
    expect(items[2]!.attributes('data-over')).toBeDefined();
    await items[2]!.trigger('drop');
    await items[0]!.trigger('dragend');
    expect(group.emitted('reorder')).toEqual([[0, 2]]);
    expect(items[0]!.attributes('draggable')).toBe('false');
  });

  it('keeps the keyboard on an item it moves, and off a button the move disables', async () => {
    const order = ref(['a', 'b', 'c']);
    const move = (from: number, to: number): void => {
      const next = [...order.value];
      next.splice(to, 0, ...next.splice(from, 1));
      order.value = next;
    };
    const wrapper = mount(
      {
        render: () =>
          h(SortableGroup, { onReorder: move }, () =>
            order.value.map((key, index) => h(SortableGroupItem, { key, index, 'data-key': key }, parts)),
          ),
      },
      { attachTo: document.body },
    );
    await settle();
    const root = wrapper.element as HTMLElement;
    const [handle, up, down] = root.querySelectorAll<HTMLButtonElement>('[data-key=c] button');
    handle!.focus();
    for (const place of [1, 0]) {
      handle!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
      await settle();
      expect(order.value.indexOf('c')).toBe(place);
      expect(document.activeElement).toBe(handle);
    }
    down!.focus();
    down!.click();
    await settle();
    expect(document.activeElement).toBe(down);
    down!.click();
    await settle();
    expect([order.value.indexOf('c'), down!.disabled]).toEqual([2, true]);
    expect(document.activeElement).toBe(handle);
    expect(up!.disabled).toBe(false);
    wrapper.unmount();
  });

  it.each([
    ['disabled', { isDisabled: true }],
    ['read-only', { isReadOnly: true }],
  ])('moves nothing in a %s form, unless its own prop says otherwise', async (_name, lock) => {
    const group = (props: Record<string, unknown>) =>
      h(SortableGroup, props, () => [0, 1].map((index) => h(SortableGroupItem, { index }, parts)));
    const wrapper = mount({
      render: () => h(FormControlProvider, lock, () => [group({}), group({ isDisabled: false, isReadOnly: false })]),
    });
    await settle();
    const [locked, open] = wrapper.findAllComponents(SortableGroup) as unknown as [VueWrapper, VueWrapper];
    expect(locked.findAll('button').every((button) => button.attributes('disabled') !== undefined)).toBe(true);
    const item = locked.get('[data-sortable-item]');
    item.get('[aria-roledescription]').element.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await settle();
    expect(item.attributes('draggable')).toBe('false');
    item.get('[aria-roledescription]').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    expect(locked.emitted('reorder')).toBeUndefined();
    await open.get('[aria-roledescription]').trigger('keydown', { key: 'ArrowDown' });
    expect(open.emitted('reorder')).toEqual([[0, 1]]);
  });

  it('speaks the language of the page', async () => {
    const { group } = await render({
      'SortableGroupMoveButton.up': 'Nach oben',
      'SortableGroupMoveButton.down': 'Nach unten',
      'SortableGroupHandle.role': 'Griff',
    });
    const [handle, up, down] = group.findAll('button');
    expect(handle!.attributes('aria-roledescription')).toBe('Griff');
    expect([up!.attributes('aria-label'), down!.text()]).toEqual(['Nach oben', 'Nach unten']);
  });
});
