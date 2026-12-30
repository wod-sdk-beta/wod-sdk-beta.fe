import { describe, expect, it, vi } from 'vitest';
import { mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils';
import { computed, defineComponent, h, nextTick, shallowRef } from 'vue';
import { Temporal } from 'temporal-polyfill';
import { DeviceClass, DeviceClassKey } from '@src/foundation/device';
import EventCalendarViewer from '@src/presentation/display/eventCalendarViewer/EventCalendarViewer.vue';
import type { EventCalendarViewerEvent } from '@src/presentation/display/eventCalendarViewer/EventCalendarViewerTypes';
import { settle } from '../../../support/Async';
import { deviceState } from '../../../support/Viewport';

/* The calendar's day in its own zone, its event rows, time grid and month cells. */

const event = (
  id: string,
  start: string,
  end: string,
  extra: Partial<EventCalendarViewerEvent> = {},
): EventCalendarViewerEvent => ({
  id,
  label: id,
  start: Temporal.ZonedDateTime.from(start),
  end: Temporal.ZonedDateTime.from(end),
  ...extra,
});

/*
 * 20:00 UTC on 30 November 2026 is 09:00 on the 30th in Pago_Pago and 10:00 on 1 December in Kiritimati, so the two
 * zones never agree with each other and no host zone can satisfy both by reading its own date.
 */
const Instant = new Date('2026-11-30T20:00:00Z');

const zones = [
  { zone: 'Pacific/Pago_Pago', today: '2026-11-30', day: '30', other: '2026-12-01', long: 'Monday, November 30' },
  { zone: 'Pacific/Kiritimati', today: '2026-12-01', day: '1', other: '2026-11-30', long: 'Tuesday, December 1' },
] as const;

function freeze(at: Date = Instant): void {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  vi.setSystemTime(at);
}

describe.each(zones)('EventCalendarViewer today in $zone', ({ zone, today, day, long }) => {
  const date = Temporal.ZonedDateTime.from(`2026-11-30T12:00[${zone}]`);

  const viewer = (view: string, events: ReadonlyArray<EventCalendarViewerEvent> = []): VueWrapper =>
    mount(EventCalendarViewer, { props: { events, date, view: view as 'month' } });

  /** The text of the buttons and cells the given class marks. */
  const marked = (wrapper: VueWrapper, selector: string, name: string): Array<string> =>
    wrapper
      .findAll(selector)
      .filter((node) => node.classes().includes(name))
      .map((node) => node.text());

  it('marks its own date in the month grid', () => {
    freeze();
    expect(marked(viewer('month'), 'button', 'bg-primary')).toEqual([day]);
  });

  it('rings its own date in the year view', () => {
    freeze();
    const ringed = viewer('year').findAll('[data-today]');
    expect(ringed.map((node) => node.attributes('aria-label'))).toEqual([`${long}, 2026`]);
  });

  it('marks its own column and draws the now line in the week grid', () => {
    freeze();
    const wrapper = viewer('week');
    const headers = marked(wrapper, 'div', 'bg-primary-soft/30');
    expect(headers).toHaveLength(1);
    expect(headers[0]).toContain(day);
    expect(wrapper.findAll('[data-now-line]')).toHaveLength(1);
  });

  it('marks its own heading in the agenda', () => {
    freeze();
    const wrapper = viewer('agenda', [
      event('Before', `2026-11-30T20:00[${zone}]`, `2026-11-30T21:00[${zone}]`),
      event('After', `2026-12-01T20:00[${zone}]`, `2026-12-01T21:00[${zone}]`),
    ]);
    const heading = marked(wrapper, 'div', 'text-primary-soft-foreground');
    const expected = Temporal.PlainDate.from(today).toLocaleString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
    expect(heading).toEqual([expected]);
  });
});

describe('EventCalendarViewer today at midnight', () => {
  it('moves the highlight to the next day of the calendar zone', async () => {
    freeze(new Date('2026-12-01T10:59:59Z'));
    const date = Temporal.ZonedDateTime.from('2026-11-30T12:00[Pacific/Pago_Pago]');
    const wrapper = mount(EventCalendarViewer, { props: { events: [], date, view: 'month' } });
    const highlighted = (): Array<string> =>
      wrapper
        .findAll('button')
        .filter((button) => button.classes().includes('bg-primary'))
        .map((button) => button.text());
    expect(highlighted()).toEqual(['30']);
    await vi.advanceTimersByTimeAsync(1000);
    expect(highlighted()).toEqual(['1']);
  });
});

describe('EventCalendarViewer event rows', () => {
  const date = Temporal.ZonedDateTime.from('2026-09-25T12:00[UTC]');
  const events = [
    event('Expo', '2026-09-22T10:00[UTC]', '2026-09-24T10:00[UTC]'),
    event('Standup', '2026-09-25T09:00[UTC]', '2026-09-25T09:30[UTC]', { color: '#1e3a8a' }),
  ];

  /** The week view as the phone day list, under an app root that declares a phone. */
  async function dayList(): Promise<VueWrapper> {
    const wrapper = mount(EventCalendarViewer, {
      props: { events, date, view: 'week' },
      global: { provide: { [DeviceClassKey as symbol]: deviceState(computed(() => DeviceClass.Phone)) } },
    });
    await nextTick();
    return wrapper;
  }

  const rows = (wrapper: VueWrapper, title: string): Array<DOMWrapper<HTMLButtonElement>> =>
    wrapper.findAll<HTMLButtonElement>('[data-time-grid-daylist] button').filter((row) => row.text().includes(title));

  it('draws the dot of an event without a color in the primary color', async () => {
    const wrapper = await dayList();
    const dot = rows(wrapper, 'Expo')[0]!.get('span[aria-hidden="true"]');
    expect(dot.attributes('style')).toContain('background: var(--color-primary)');
    const colored = rows(wrapper, 'Standup')[0]!.get('span[aria-hidden="true"]');
    expect(colored.attributes('style')).toContain('background');
    expect(colored.attributes('style')).not.toContain('--color-primary');
  });

  it('labels a multi-day event with its days in the phone day list, as the agenda does', async () => {
    const wrapper = await dayList();
    expect(rows(wrapper, 'Expo')).toHaveLength(3);
    for (const row of rows(wrapper, 'Expo')) expect(row.text()).toContain('Sep 22 – Sep 24');
  });

  it('selects the event a row names', async () => {
    const wrapper = await dayList();
    await rows(wrapper, 'Standup')[0]!.trigger('click');
    expect((wrapper.emitted('event-click')![0]![0] as EventCalendarViewerEvent).id).toBe('Standup');
  });

  it('names an untitled event in every place it is drawn', () => {
    const untitled = [
      event('Bar', '2026-09-22T10:00[UTC]', '2026-09-24T10:00[UTC]', { label: undefined }),
      event('Pill', '2026-09-25T09:00[UTC]', '2026-09-25T10:00[UTC]', { label: undefined }),
      event('Day', '2026-09-25T00:00[UTC]', '2026-09-26T00:00[UTC]', { label: undefined, isAllDay: true }),
    ];
    for (const [view, count] of [
      ['month', 3],
      ['week', 5],
      ['agenda', 2],
    ] as const) {
      const wrapper = mount(EventCalendarViewer, { props: { events: untitled, date, view } });
      const named = wrapper.findAll('button').filter((button) => button.text().includes('(no title)'));
      expect(named, view).toHaveLength(count);
    }
  });
});

describe('EventCalendarViewer day sheet', () => {
  it('lists every event of a full day and reports the one pressed', async () => {
    const date = Temporal.ZonedDateTime.from('2026-09-25T12:00[UTC]');
    const events = [1, 2, 3, 4, 5].map((hour) =>
      event(`S${hour}`, `2026-09-16T0${hour}:00[UTC]`, `2026-09-16T0${hour}:30[UTC]`),
    );
    const wrapper = mount(EventCalendarViewer, { props: { events, date }, attachTo: document.body });
    await settle();
    await wrapper
      .findAll('button')
      .find((button) => button.text() === '+1 more')!
      .trigger('click');
    await settle();

    const sheet = document.body.querySelector('[data-month-day-panel]')!;
    expect(sheet.textContent).toContain('Wednesday, September 16');
    expect(sheet.textContent).toContain('5 events');
    const rows = Array.from(sheet.querySelectorAll<HTMLButtonElement>('li button'));
    expect(rows.map((row) => row.textContent?.trim().slice(0, 2))).toEqual(['S1', 'S2', 'S3', 'S4', 'S5']);
    rows[4]!.click();
    expect((wrapper.emitted('event-click')![0]![0] as EventCalendarViewerEvent).id).toBe('S5');
  });
});

describe('EventCalendarViewer toolbarExtra slot', () => {
  it('draws the extra header controls', () => {
    const wrapper = mount(EventCalendarViewer, {
      props: { events: [] },
      slots: { toolbarExtra: () => h('b', { 'data-extra': '' }, 'Filters') },
    });
    expect(wrapper.find('[data-extra]').exists()).toBe(true);
  });

  it('draws the controls of a slot that arrives after mount', async () => {
    const isFiltering = shallowRef(false);
    const filters = { toolbarExtra: () => h('b', { 'data-extra': '' }, 'Filters') };
    const wrapper = mount(
      defineComponent(() => () => h(EventCalendarViewer, { events: [] }, isFiltering.value ? filters : {})),
    );
    expect(wrapper.find('[data-extra]').exists()).toBe(false);
    isFiltering.value = true;
    await nextTick();
    expect(wrapper.find('[data-extra]').exists()).toBe(true);
  });
});

describe('EventCalendarViewer now line', () => {
  const nowLineTop = (wrapper: VueWrapper): string => wrapper.get<HTMLElement>('[data-now-line]').element.style.top;

  const day = (hourRange?: readonly [number, number]): VueWrapper =>
    mount(EventCalendarViewer, {
      props: { events: [], date: Temporal.ZonedDateTime.from('2026-11-30T12:00[UTC]'), view: 'day', hourRange },
    });

  /** Shows or hides the page. */
  function show(state: DocumentVisibilityState): void {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
    document.dispatchEvent(new Event('visibilitychange'));
  }

  it('moves each minute without a change around it', async () => {
    freeze();
    const wrapper = day();
    // An hour is 48px, so 20:00 sits at 960px and a minute is 0.8px.
    expect(nowLineTop(wrapper)).toBe('960px');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(nowLineTop(wrapper)).toBe('960.8px');
    await vi.advanceTimersByTimeAsync(29 * 60_000);
    expect(nowLineTop(wrapper)).toBe('984px');
  });

  it('stands still while the page is hidden, and catches up when it shows', async () => {
    freeze();
    const wrapper = day();
    show('hidden');
    await vi.advanceTimersByTimeAsync(30 * 60_000);
    expect(nowLineTop(wrapper)).toBe('960px');
    show('visible');
    await nextTick();
    expect(nowLineTop(wrapper)).toBe('984px');
  });

  it('leaves the grid with the last hour drawn', async () => {
    freeze(new Date('2026-11-30T16:59:00Z'));
    const wrapper = day([9, 17]);
    expect(nowLineTop(wrapper)).toBe('383.2px');
    await vi.advanceTimersByTimeAsync(2 * 60_000);
    expect(wrapper.find('[data-now-line]').exists()).toBe(false);
  });
});

describe('EventCalendarViewer time grid blocks', () => {
  const blocks = (wrapper: VueWrapper, id: string): Array<DOMWrapper<HTMLButtonElement>> =>
    wrapper.findAll<HTMLButtonElement>('[data-time-grid] button').filter((block) => block.text().includes(id));

  const week = (date: string, events: ReadonlyArray<EventCalendarViewerEvent>, extra: Record<string, unknown> = {}) =>
    mount(EventCalendarViewer, { props: { events, date: Temporal.ZonedDateTime.from(date), view: 'week', ...extra } });

  const box = (block: DOMWrapper<HTMLButtonElement>): readonly [string, string] => [
    block.element.style.top,
    block.element.style.height,
  ];

  it('continues an event across midnight into the next column', () => {
    const wrapper = week('2026-09-23T12:00[UTC]', [event('Party', '2026-09-22T22:00[UTC]', '2026-09-23T02:00[UTC]')]);
    expect(blocks(wrapper, 'Party').map(box)).toEqual([
      ['1056px', '96px'],
      ['0px', '96px'],
    ]);
  });

  it('splits an event across a week and a year boundary between the two weeks', () => {
    // Saturday 2 January 2027 ends the week that began on 27 December 2026.
    const events = [event('Trip', '2026-12-31T22:00[UTC]', '2027-01-03T03:00[UTC]')];
    expect(blocks(week('2026-12-30T12:00[UTC]', events), 'Trip').map(box)).toEqual([
      ['1056px', '96px'],
      ['0px', '1152px'],
      ['0px', '1152px'],
    ]);
    expect(blocks(week('2027-01-04T12:00[UTC]', events), 'Trip').map(box)).toEqual([['0px', '144px']]);
  });

  it.each([
    // The clocks skip from 02:00 to 03:00: one hour passes between 01:30 and 03:30.
    ['skips', '2026-03-08', '-05:00', '-04:00', ['72px', '96px']],
    // The clocks repeat 01:00 to 02:00: three hours pass between 00:30 and 02:30.
    ['repeats', '2026-11-01', '-04:00', '-05:00', ['24px', '96px']],
  ])(
    'draws an event over an hour the clocks %s between the times it is labelled with',
    (kind, day, from, to, place) => {
      const [start, end] = kind === 'skips' ? ['01:30', '03:30'] : ['00:30', '02:30'];
      const zone = '[America/New_York]';
      const wrapper = week(`${day}T12:00${zone}`, [
        event('Shift', `${day}T${start}${from}${zone}`, `${day}T${end}${to}${zone}`),
      ]);
      expect(blocks(wrapper, 'Shift').map(box)).toEqual([place]);
    },
  );

  it('writes when an event starts, also when that is before the hours drawn', () => {
    const wrapper = week('2026-09-23T12:00[UTC]', [event('Shift', '2026-09-23T07:30[UTC]', '2026-09-23T11:00[UTC]')], {
      hourRange: [9, 17],
    });
    expect(blocks(wrapper, 'Shift').map((block) => block.text())).toEqual(['07:30 AMShift']);
    expect(blocks(wrapper, 'Shift').map(box)).toEqual([['0px', '96px']]);
  });

  it('gives each of many events at one time a column of its own', () => {
    const events = Array.from({ length: 12 }, (_, index) =>
      event(`E${index}.`, '2026-09-23T10:00[UTC]', '2026-09-23T11:00[UTC]'),
    );
    const wrapper = week('2026-09-23T12:00[UTC]', events);
    const styles = events.map(({ id }) => blocks(wrapper, id)[0]!.attributes('style')!);
    const starts = styles.map((style) => style.match(/inset-inline-start: calc\(([\d.]+)%/)?.[1]);
    expect(starts.map(Number)).toEqual(events.map((_, index) => expect.closeTo((index / 12) * 100, 5)));
  });

  it('marks the column of today for a screen reader', () => {
    freeze();
    const current = week('2026-11-30T12:00[UTC]', []).findAll('[aria-current="date"]');
    expect(current.map((header) => header.text())).toEqual(['30 Mon']);
  });
});

describe('EventCalendarViewer with an event that ends as it starts', () => {
  it.each(['day', 'week', 'month', 'year', 'agenda'] as const)('draws it once in the %s view', (view) => {
    const wrapper = mount(EventCalendarViewer, {
      props: {
        events: [event('Deadline', '2026-09-25T00:00[UTC]', '2026-09-25T00:00[UTC]')],
        date: Temporal.ZonedDateTime.from('2026-09-25T12:00[UTC]'),
        view,
      },
    });
    const named = view === 'year' ? '[data-event-count]' : 'button';
    const drawn = wrapper.findAll(named).filter((node) => view === 'year' || node.text().includes('Deadline'));
    expect(drawn).toHaveLength(1);
  });
});

describe('EventCalendarViewer month cells', () => {
  const date = Temporal.ZonedDateTime.from('2026-11-30T12:00[UTC]');

  const month = (events: ReadonlyArray<EventCalendarViewerEvent>): VueWrapper =>
    mount(EventCalendarViewer, { props: { events, date, view: 'month' } });

  it('names each date with its month and year, and marks today', () => {
    freeze();
    const wrapper = month([]);
    const names = wrapper.findAll('button[aria-label*="2026"]').map((button) => button.attributes('aria-label'));
    expect(names).toHaveLength(42);
    expect(names.slice(0, 2)).toEqual(['Nov 1, 2026', 'Nov 2, 2026']);
    expect(new Set(names).size).toBe(42);
    const current = wrapper.findAll('[aria-current="date"]').map((button) => button.attributes('aria-label'));
    expect(current).toEqual(['Nov 30, 2026']);
  });

  it('names an all-day event without a time, and an untitled one by the words it draws', () => {
    const wrapper = month([
      event('Holiday', '2026-11-10T00:00[UTC]', '2026-11-11T00:00[UTC]', { isAllDay: true }),
      event('8f14e45f', '2026-11-11T09:00[UTC]', '2026-11-11T10:00[UTC]', { label: undefined }),
      event('c9f0f895', '2026-11-17T09:00[UTC]', '2026-11-18T10:00[UTC]', { label: undefined }),
    ]);
    const names = wrapper
      .findAll('[data-day] button, [data-event-bar]')
      .map((button) => button.attributes('aria-label'));
    expect(names.sort()).toEqual([
      '(no title) at 09:00 AM',
      '(no title), Nov 17, 2026 – Nov 18, 2026',
      'Holiday, All day',
    ]);
  });

  it('keeps the open day sheet when the product moves the date to the day pressed', async () => {
    const focused = shallowRef(date);
    mount(
      defineComponent(
        () => () =>
          h(EventCalendarViewer, {
            events: [],
            date: focused.value,
            view: 'month',
            onSlotClick: (day: Temporal.PlainDate) => (focused.value = day.toZonedDateTime('UTC')),
          }),
      ),
      {
        attachTo: document.body,
        global: { provide: { [DeviceClassKey as symbol]: deviceState(computed(() => DeviceClass.Phone)) } },
      },
    );
    await settle();
    document.querySelector<HTMLButtonElement>('button[aria-label^="Nov 12"]')!.click();
    await settle();
    expect(focused.value.day).toBe(12);
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain('Thursday, November 12');
  });
});

describe('EventCalendarViewer in another calendar', () => {
  it.each(['month', 'year', 'agenda'] as const)('draws the events of ISO dates in the %s view', (view) => {
    freeze();
    const wrapper = mount(EventCalendarViewer, {
      props: {
        events: [
          event('Expo', '2026-11-30T09:00[UTC]', '2026-12-02T10:00[UTC]'),
          event('Standup', '2026-11-30T12:00[UTC]', '2026-11-30T12:30[UTC]'),
        ],
        date: Temporal.ZonedDateTime.from('2026-11-30T12:00[UTC][u-ca=gregory]'),
        view,
      },
    });
    if (view === 'year') expect(wrapper.findAll('[data-event-count]')).toHaveLength(3);
    else for (const title of ['Expo', 'Standup']) expect(wrapper.text()).toContain(title);
    // Today shares its calendar with the days drawn, so it is still marked.
    expect(wrapper.findAll('[aria-current="date"]')).toHaveLength(1);
  });

  it('keeps the calendar of the date when it returns to today', async () => {
    freeze();
    const date = Temporal.ZonedDateTime.from('2026-06-01T12:00[UTC][u-ca=gregory]');
    const wrapper = mount(EventCalendarViewer, { props: { events: [], date, view: 'day' } });
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Today')!
      .trigger('click');
    const [next] = wrapper.emitted('update:date')![0] as [Temporal.ZonedDateTime];
    expect(next.calendarId).toBe('gregory');
    expect(next.toPlainDate().withCalendar('iso8601').toString()).toBe('2026-11-30');
  });
});

describe('EventCalendarViewer year on a phone', () => {
  it('gives each day that only reads a role that carries its name', () => {
    const wrapper = mount(EventCalendarViewer, {
      props: { events: [], date: Temporal.ZonedDateTime.from('2026-11-30T12:00[UTC]'), view: 'year' },
      global: { provide: { [DeviceClassKey as symbol]: deviceState(computed(() => DeviceClass.Phone)) } },
    });
    const named = wrapper.findAll('section span[aria-label]');
    expect(named).toHaveLength(365);
    expect(new Set(named.map((day) => day.attributes('role')))).toEqual(new Set(['img']));
  });
});
