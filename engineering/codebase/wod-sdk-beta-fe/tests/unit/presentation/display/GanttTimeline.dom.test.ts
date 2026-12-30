import { describe, expect, it, vi } from 'vitest';
import { mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import { Temporal } from 'temporal-polyfill';
import { LocaleProvider } from '@src/foundation/i18n';
import { GanttTimeline, type GanttTimelineProps, type GanttTimelineTask } from '@src/presentation/display';

const day = (text: string): Temporal.PlainDate => Temporal.PlainDate.from(text);

const task = (id: string, start: string, end: string, extra: Partial<GanttTimelineTask> = {}): GanttTimelineTask => ({
  id,
  label: id,
  start: day(start),
  end: day(end),
  ...extra,
});

/** Monday 2 March to Friday 6 March 2026. */
const week = task('Week', '2026-03-02', '2026-03-06');

const chart = (props: Partial<GanttTimelineProps>): VueWrapper =>
  mount(GanttTimeline, { props: { tasks: [week], ...props } });

const bar = (wrapper: VueWrapper, name: string): Omit<DOMWrapper<HTMLButtonElement>, 'exists'> =>
  wrapper.get<HTMLButtonElement>(`button[aria-label^="${name}:"]`);

/** Where a bar starts and how wide it is, in px; each of its ends keeps 4px of its day free. */
function place(wrapper: VueWrapper, name: string): ReadonlyArray<string | undefined> {
  const style = bar(wrapper, name).attributes('style') ?? '';
  return [style.match(/inset-inline-start: ([^;]+)/)?.[1], style.match(/width: ([^;]+)/)?.[1]];
}

describe('GanttTimeline', () => {
  it('is a named group, not a grid without rows', () => {
    const wrapper = chart({});
    expect(wrapper.attributes('role')).toBe('group');
    expect(wrapper.attributes('aria-label')).toBe('Gantt chart');
  });

  it('names each milestone by its label', () => {
    const wrapper = chart({ milestones: [{ id: 'm', label: 'Release', date: day('2026-03-04') }] });
    expect(wrapper.get('svg polygon title').text()).toBe('Release');
  });

  it('writes its months and task dates in the locale of the provider', () => {
    const wrapper = mount(LocaleProvider, {
      props: { locale: 'de-DE' },
      slots: { default: () => h(GanttTimeline, { tasks: [week], from: day('2026-03-01') }) },
    });
    expect(wrapper.text()).toContain('März 26');
    expect(wrapper.get('button').attributes('aria-label')).toBe('Week: 2.3.2026 – 6.3.2026');
  });

  it('names a task by the label it draws, also a number', () => {
    const wrapper = chart({ tasks: [task('t-1', '2026-03-02', '2026-03-03', { label: 42 })] });
    expect(wrapper.get('button').attributes('aria-label')).toBe('42: 3/2/2026 – 3/3/2026');
  });

  it('reports the task whose bar is pressed', async () => {
    const wrapper = chart({});
    await bar(wrapper, 'Week').trigger('click');
    expect(wrapper.emitted('task-click')).toEqual([[week]]);
  });
});

describe('GanttTimeline range', () => {
  it('draws one gridline layer for all the rows', () => {
    const wrapper = chart({ tasks: ['a', 'b', 'c'].map((id) => ({ ...week, id })) });
    const layers = wrapper.findAll('div[aria-hidden="true"]');
    expect(layers.map((layer) => layer.element.children.length)).toEqual([5]);
  });

  /** The texts of the day header, a month name above the number where a month is named. */
  const header = (wrapper: VueWrapper): ReadonlyArray<string> =>
    wrapper.findAll('.tabular-nums').map((cell) => cell.text());

  it('names the month of a range inside one month', () => {
    expect(header(chart({}))).toEqual(['Mar 262', '3', '4', '5', '6']);
  });

  it('names each month it enters, with its year', () => {
    const wrapper = chart({ tasks: [task('Turn', '2026-12-30', '2027-01-02')] });
    expect(header(wrapper)).toEqual(['Dec 2630', '31', 'Jan 271', '2']);
  });

  it('draws a stated range before any task exists', () => {
    const wrapper = chart({ tasks: [], from: day('2026-03-02'), to: day('2026-03-04') });
    expect(header(wrapper)).toEqual(['Mar 262', '3', '4']);
  });

  it('draws only the part of a bar inside a stated range, and no bar for a task outside it', () => {
    const wrapper = chart({
      tasks: [
        week,
        task('Before', '2026-02-20', '2026-03-03'),
        task('After', '2026-03-05', '2026-03-20'),
        task('Gone', '2026-02-01', '2026-02-10'),
      ],
      from: day('2026-03-02'),
      to: day('2026-03-06'),
    });
    expect(place(wrapper, 'Week')).toEqual(['4px', '192px']);
    expect(place(wrapper, 'Before')).toEqual(['4px', '72px']);
    expect(place(wrapper, 'After')).toEqual(['124px', '72px']);
    expect(wrapper.find('button[aria-label^="Gone"]').exists()).toBe(false);
    expect(wrapper.text()).toContain('Gone');
  });

  it('fills the days done, not a share of the part drawn', () => {
    // Half of ten days is five: two before the range and three of the eight inside it.
    const wrapper = chart({
      tasks: [task('Build', '2026-03-02', '2026-03-11', { progress: 0.5 })],
      from: day('2026-03-04'),
      to: day('2026-03-11'),
    });
    expect(bar(wrapper, 'Build').get('[aria-hidden="true"]').attributes('style')).toContain('width: 37.5%');
  });
});

describe('GanttTimeline today', () => {
  it('moves the today line to the next day at midnight', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    // Local time, as the chart reads the viewer's day.
    vi.setSystemTime(new Date(2026, 2, 3, 23, 58, 30));
    const wrapper = chart({});
    // A day is 40px wide and the line crosses its middle: the 3rd is the second day.
    expect(wrapper.get('svg line').attributes('x1')).toBe('60');
    await vi.advanceTimersByTimeAsync(90_000);
    await nextTick();
    expect(wrapper.get('svg line').attributes('x1')).toBe('100');
  });
});
