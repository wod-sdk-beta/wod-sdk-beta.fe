import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, nextTick, ref } from 'vue';
import { KanbanBoard, KanbanCard, KanbanColumn } from '@src/presentation/display';
import { settle } from '../../../support/Async';
import { KanbanBoardHarness } from './KanbanBoardHarness';

function mountBoard(props: Record<string, unknown> = {}): VueWrapper {
  return mount(KanbanBoardHarness, { props, attachTo: document.body });
}

function column(wrapper: VueWrapper, key: string): Array<string> {
  return wrapper.findAll(`[data-column-key=${key}] [data-item-key]`).map((card) => card.text());
}

function card(itemKey: string): HTMLElement {
  return document.querySelector<HTMLElement>(`[data-item-key=${itemKey}]`)!;
}

async function alt(key: string): Promise<void> {
  (document.activeElement as HTMLElement).dispatchEvent(
    new KeyboardEvent('keydown', { key, altKey: true, bubbles: true, cancelable: true }),
  );
  for (let tick = 0; tick < 3; tick += 1) await nextTick();
}

describe('KanbanBoard', () => {
  it('names columns, describes cards and reorders by keyboard without losing focus', async () => {
    const wrapper = mountBoard();
    const todo = wrapper.get('[data-column-key=todo]');
    expect(wrapper.get(`#${todo.attributes('aria-labelledby')}`).text()).toBe('To do');
    const hint = document.getElementById(card('t1').getAttribute('aria-describedby')!);
    expect(hint?.textContent?.trim()).toBe('Press Alt with the arrow keys to move this card.');
    card('t1').focus();
    await alt('ArrowUp');
    expect(wrapper.emitted('applied')).toBeUndefined();
    await alt('ArrowDown');
    expect(wrapper.emitted('applied')).toEqual([
      [{ itemKey: 't1', fromColumn: 'todo', fromIndex: 0, toColumn: 'todo', toIndex: 1 }],
    ]);
    expect(column(wrapper, 'todo')).toEqual(['Draw icons', 'Write spec']);
    expect(document.activeElement).toBe(card('t1'));
    expect(wrapper.get('[aria-live]').text()).toBe('Moved Write spec to To do, position 2 of 2');
  });

  it('moves across columns, keeping the row where it can, and stops at the last column', async () => {
    const wrapper = mountBoard();
    card('t2').focus();
    await alt('ArrowRight');
    expect(column(wrapper, 'doing')).toEqual(['Build board', 'Draw icons']);
    await alt('ArrowRight');
    expect(column(wrapper, 'done')).toEqual(['Draw icons']);
    await alt('ArrowRight');
    expect(wrapper.emitted('applied')).toHaveLength(2);
    expect(document.activeElement).toBe(card('t2'));
    await alt('ArrowLeft');
    expect(column(wrapper, 'doing')).toEqual(['Draw icons', 'Build board']);
  });

  it('keeps a locked card in place', async () => {
    const wrapper = mountBoard({ isLocked: true });
    expect(card('t1').getAttribute('draggable')).toBe('false');
    expect(card('t1').hasAttribute('aria-describedby')).toBe(false);
    card('t1').focus();
    await alt('ArrowDown');
    expect(wrapper.emitted('applied')).toBeUndefined();
  });

  it('mirrors the sideways keys in a right-to-left board', async () => {
    const wrapper = mountBoard();
    card('t2').style.direction = 'rtl';
    card('t2').focus();
    await alt('ArrowRight');
    expect(wrapper.emitted('applied')).toBeUndefined();
    await alt('ArrowLeft');
    expect(column(wrapper, 'doing')).toEqual(['Build board', 'Draw icons']);
  });

  it('ends the drag of a card that a refresh removes', async () => {
    const cards = ref(['a', 'b']);
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(KanbanBoard, () =>
            h(KanbanColumn, { columnKey: 'todo', title: 'To do' }, () =>
              cards.value.map((itemKey, index) => h(KanbanCard, { key: itemKey, itemKey, index }, () => itemKey)),
            ),
          ),
      }),
      { attachTo: document.body },
    );
    card('a').dispatchEvent(new Event('dragstart', { bubbles: true, cancelable: true }));
    await nextTick();
    expect(wrapper.attributes('data-dragging')).toBe('');
    cards.value = ['b'];
    await nextTick();
    expect(wrapper.attributes('data-dragging')).toBeUndefined();
  });

  it('passes attributes first bound after mount to its root', async () => {
    const bag = ref<Record<string, unknown>>({});
    const wrapper = mount(defineComponent({ setup: () => () => h(KanbanBoard, bag.value, () => []) }));
    await settle();
    bag.value = { 'data-x': '1' };
    await settle();
    expect(wrapper.get('div').attributes('data-x')).toBe('1');
  });
});
