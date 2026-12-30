import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { page } from 'vitest/browser';
import { h, type Component } from 'vue';
import { Temporal } from 'temporal-polyfill';
import { GanttTimeline, ScheduleView } from '@src/presentation/display';
import '@src/index.css';

/* Under `dir="rtl"` the hour and day headers run right to left, so a block must sit under its own header cell. */

const at = (time: string): Temporal.ZonedDateTime => Temporal.ZonedDateTime.from(`2026-03-02T${time}[UTC]`);
const day = (text: string): Temporal.PlainDate => Temporal.PlainDate.from(text);

let wrapper: VueWrapper | null = null;
beforeAll(async () => {
  await page.viewport(1200, 800);
});
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

function mountRtl(component: Component, props: Record<string, unknown>): HTMLElement {
  wrapper = mount({ render: () => h('div', { dir: 'rtl' }, h(component, props)) }, { attachTo: document.body });
  return wrapper.element as HTMLElement;
}

/** The box of the one element whose own text is `text`. */
function boxOf(root: HTMLElement, text: string): DOMRect {
  const cell = [...root.querySelectorAll<HTMLElement>('*')].find(
    (node) => node.childElementCount === 0 && node.textContent.trim() === text,
  );
  if (!cell) throw new Error(`No element reads "${text}"`);
  return cell.getBoundingClientRect();
}

const middle = (box: DOMRect): number => box.left + box.width / 2;

describe('time grids that run right to left', () => {
  it('puts a booking under its hour', () => {
    const root = mountRtl(ScheduleView, {
      resources: [{ id: 'r1', label: 'Room' }],
      bookings: [{ id: 'Sync', resourceId: 'r1', start: at('09:00'), end: at('10:00') }],
      date: at('00:00'),
      hourRange: [8, 12],
    });
    expect(boxOf(root, '08:00').left).toBeGreaterThan(boxOf(root, '09:00').left);
    const booking = root.querySelector('button')!.getBoundingClientRect();
    expect(Math.abs(middle(booking) - middle(boxOf(root, '09:00')))).toBeLessThan(2);
  });

  it('puts a bar, a milestone and an arrow under their days', () => {
    const root = mountRtl(GanttTimeline, {
      tasks: [
        { id: 'a', label: 'Design', start: day('2026-03-02'), end: day('2026-03-02') },
        { id: 'b', label: 'Build', start: day('2026-03-04'), end: day('2026-03-04') },
      ],
      dependencies: [{ from: 'a', to: 'b' }],
      milestones: [{ id: 'm', label: 'Release', date: day('2026-03-03') }],
      // Past the last task, so nothing sits in the middle, where a chart that is not mirrored looks the same.
      to: day('2026-03-08'),
    });
    expect(boxOf(root, '2').left).toBeGreaterThan(boxOf(root, '8').left);
    const [design, build] = [...root.querySelectorAll('button')].map((bar) => bar.getBoundingClientRect());
    expect(Math.abs(middle(design!) - middle(boxOf(root, '2')))).toBeLessThan(2);
    expect(Math.abs(middle(build!) - middle(boxOf(root, '4')))).toBeLessThan(2);
    const milestone = root.querySelector('polygon:has(title)')!.getBoundingClientRect();
    expect(Math.abs(middle(milestone) - middle(boxOf(root, '3')))).toBeLessThan(2);
    // The arrow leaves the left edge of the first bar and reaches the right edge of the second.
    const arrow = root.querySelector('path')!.getBoundingClientRect();
    expect(arrow.right).toBeLessThanOrEqual(design!.left + 1);
    expect(arrow.left).toBeGreaterThanOrEqual(build!.right - 1);
  });
});
