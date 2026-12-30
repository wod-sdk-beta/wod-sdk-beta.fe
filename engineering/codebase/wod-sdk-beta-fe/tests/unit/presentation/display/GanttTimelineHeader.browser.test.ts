import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { Temporal } from 'temporal-polyfill';
import { GanttTimeline } from '@src/presentation/display/ganttTimeline';
import '@src/index.css';

/* The month a day header names stays on one line in its 40px column, so the day number below it stays in the header. */

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

const day = (iso: string): Temporal.PlainDate => Temporal.PlainDate.from(iso);

/** The box of the text an element draws, which may be larger than the box of the element. */
function textBox(element: Element): DOMRect {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect();
}

describe.each([242, 390])('GanttTimeline header in a box %ipx wide', (width) => {
  /** Mounts a chart from the middle of a month, and returns the cell of its first day. */
  function firstCell(): HTMLElement {
    const tasks = [{ id: 'a', label: 'Design', start: day('2026-01-05'), end: day('2026-01-09') }];
    wrapper = mount(
      { render: () => h('div', { style: `width: ${width}px` }, [h(GanttTimeline, { tasks, labelWidth: 80 })]) },
      { attachTo: document.body },
    );
    return (wrapper.element as HTMLElement).querySelector<HTMLElement>('.tabular-nums')!;
  }

  it('names the month on one line, whole, inside its column', () => {
    const cell = firstCell();
    const [month] = cell.children;
    const column = cell.getBoundingClientRect();
    const text = textBox(month!);

    expect(month!.textContent!.trim()).toBe('Jan 26');
    expect(month!.getClientRects()).toHaveLength(1);
    expect(text.height).toBeLessThan(20);
    expect(text.left).toBeGreaterThanOrEqual(column.left);
    expect(text.right).toBeLessThanOrEqual(column.right);
  });

  it('keeps the day number under the month inside the header', () => {
    const cell = firstCell();
    const number = cell.children[1]!;

    expect(number.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      cell.parentElement!.getBoundingClientRect().bottom,
    );
  });
});
