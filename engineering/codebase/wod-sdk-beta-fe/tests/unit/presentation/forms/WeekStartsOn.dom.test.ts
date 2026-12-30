import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type Component } from 'vue';
import { Temporal } from 'temporal-polyfill';
import { Weekday } from '@src/foundation/datetime/Weekday';
import { LocaleProvider } from '@src/foundation/i18n';
import {
  CalendarPicker,
  DateInput,
  DatePicker,
  DateRangePicker,
  DateTimeInput,
  RangeCalendarPicker,
} from '@src/presentation/forms';
import MonthGrid from '@src/presentation/forms/MonthGrid.vue';
import { settle } from '../../../support/Async';

/* The first weekday of the month grid and of every control that draws it, and the pickers' trigger words. */

const day = (date: string): Temporal.PlainDate => Temporal.PlainDate.from(date);

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

function render(component: Component, props: Record<string, unknown> = {}, locale?: string): VueWrapper {
  const child = () => h(component, props);
  const root = locale === undefined ? child : () => h(LocaleProvider, { locale }, { default: child });
  return mount({ render: root }, { attachTo: document.body });
}

/** Opens the panel of a control from its only panel button. */
async function open(wrapper: VueWrapper): Promise<void> {
  wrapper.get<HTMLButtonElement>('button[aria-haspopup="dialog"]').element.click();
  await settle();
}

/** The dates of the grid's first week, as drawn. */
const firstRow = (): Array<string> =>
  Array.from(document.querySelector('[role="row"]')!.children, (cell) => cell.getAttribute('data-date')!);

/** The weekday row above the grid, as read. */
const headers = (): Array<string> =>
  Array.from(document.querySelector('[role="grid"]')!.previousElementSibling!.children, (cell) =>
    cell.textContent!.trim(),
  );

const cell = (date: string): HTMLElement => document.querySelector<HTMLElement>(`[data-date="${date}"]`)!;

async function press(key: string): Promise<void> {
  document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  await settle();
}

/** A weekday's short English name. */
const english = (date: string): string =>
  new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));

/** 15 September 2026 is a Tuesday; September opens on a Tuesday too. */
const month = day('2026-09-01');

describe('MonthGrid', () => {
  const grid = (props: Record<string, unknown> = {}, locale?: string): VueWrapper =>
    render(MonthGrid, { label: 'Calendar', viewMonth: month, focusedDate: day('2026-09-15'), ...props }, locale);

  it.each([
    [undefined, '2026-08-30', '2026-09-05'],
    ['en', '2026-08-30', '2026-09-05'],
    ['ru', '2026-08-31', '2026-09-06'],
    ['uz', '2026-08-31', '2026-09-06'],
  ])('starts its rows on the first day of locale %s', (locale, first, last) => {
    grid({}, locale);
    expect([firstRow()[0], firstRow()[6]]).toEqual([first, last]);
  });

  it.each([
    [Weekday.Monday, '2026-08-31'],
    [Weekday.Tuesday, '2026-09-01'],
    [Weekday.Wednesday, '2026-08-26'],
    [Weekday.Thursday, '2026-08-27'],
    [Weekday.Friday, '2026-08-28'],
    [Weekday.Saturday, '2026-08-29'],
    [Weekday.Sunday, '2026-08-30'],
  ])('starts the headers and the rows on weekStartsOn %i', (weekStartsOn, first) => {
    grid({ weekStartsOn });
    expect(firstRow()[0]).toBe(first);
    expect(headers()).toEqual(firstRow().map(english));
    expect(document.querySelectorAll('[role="gridcell"]')).toHaveLength(42);
  });

  it.each([
    [Weekday.Sunday, '2026-09-13', '2026-09-19'],
    [Weekday.Monday, '2026-09-14', '2026-09-20'],
    [Weekday.Saturday, '2026-09-12', '2026-09-18'],
    [Weekday.Tuesday, '2026-09-15', '2026-09-21'],
  ])('reaches the edges of a week that starts on %i with Home and End', async (weekStartsOn, first, last) => {
    const wrapper = mount(MonthGrid, {
      props: {
        label: 'Calendar',
        viewMonth: month,
        focusedDate: day('2026-09-15'),
        weekStartsOn,
        'onUpdate:focusedDate': (focusedDate: Temporal.PlainDate) => wrapper.setProps({ focusedDate }),
      },
      attachTo: document.body,
    });
    cell('2026-09-15').focus();

    await press('Home');
    expect(document.activeElement).toBe(cell(first));
    await press('End');
    expect(document.activeElement).toBe(cell(last));
  });
});

describe('CalendarPicker', () => {
  it('reads the locale, and `weekStartsOn` over it', async () => {
    render(CalendarPicker, { defaultValue: day('2026-09-15') }, 'ru');
    expect(firstRow()[0]).toBe('2026-08-31');
    cell('2026-09-15').focus();
    await press('Home');
    expect(document.activeElement).toBe(cell('2026-09-14'));
    document.body.innerHTML = '';

    render(CalendarPicker, { defaultValue: day('2026-09-15'), weekStartsOn: Weekday.Sunday }, 'ru');
    expect(firstRow()[0]).toBe('2026-08-30');
  });
});

describe('RangeCalendarPicker', () => {
  it('keeps a range highlighted across the rows of the week it was given', async () => {
    render(RangeCalendarPicker, {
      defaultValue: { start: day('2026-09-11'), end: day('2026-09-15') },
      weekStartsOn: Weekday.Saturday,
    });
    expect(firstRow()[0]).toBe('2026-08-29');
    const rows = Array.from(document.querySelectorAll('[role="row"]'), (row) =>
      Array.from(row.querySelectorAll('[data-range-start], [data-in-range], [data-range-end]'), (day) =>
        day.getAttribute('data-date'),
      ),
    );
    // Friday the 11th closes its week; Saturday the 12th opens the next one.
    expect(rows[1]).toEqual(['2026-09-11']);
    expect(rows[2]).toEqual(['2026-09-12', '2026-09-13', '2026-09-14', '2026-09-15']);
  });
});

describe.each([
  ['DatePicker', DatePicker, { defaultValue: day('2026-09-15') }],
  ['DateInput', DateInput, { defaultValue: day('2026-09-15') }],
  ['DateRangePicker', DateRangePicker, { defaultValue: { start: day('2026-09-15'), end: day('2026-09-17') } }],
  ['DateTimeInput', DateTimeInput, { defaultValue: Temporal.PlainDateTime.from('2026-09-15T10:00') }],
] as const)('%s', (_name, component, props) => {
  it('opens a calendar that starts on the first day of the locale', async () => {
    await open(render(component, props, 'uz'));
    expect(firstRow()[0]).toBe('2026-08-31');
  });

  it('starts the calendar on `weekStartsOn`', async () => {
    await open(render(component, { ...props, weekStartsOn: Weekday.Wednesday }, 'uz'));
    expect(firstRow()[0]).toBe('2026-08-26');
  });
});

const RealDateTimeFormat = Intl.DateTimeFormat;

/* What Chrome's ICU answers for Uzbek, which it carries no data for: the root "M9" for a month. */
function stubChromeUzbek(): void {
  vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function (
    locale?: string | Array<string>,
    options?: Intl.DateTimeFormatOptions,
  ) {
    const real = new RealDateTimeFormat(locale, options);
    if (typeof locale !== 'string' || !locale.startsWith('uz')) return real;
    const format = (instant: number): string => {
      const date = new Date(instant);
      const parts: Array<string | number> = [`M${date.getUTCMonth() + 1}`];
      if (options?.day !== undefined) parts.push(date.getUTCDate());
      if (options?.year !== undefined) parts.push(date.getUTCFullYear());
      return parts.join(' ');
    };
    return Object.defineProperty(real, 'format', { value: format });
  } as never);
}

describe('the trigger text where the runtime has no Uzbek data', () => {
  /* The date-name probe caches per locale, so each test names a locale of its own. */
  it('DatePicker names the month in Uzbek', () => {
    stubChromeUzbek();
    const wrapper = render(DatePicker, { defaultValue: day('2026-09-15') }, 'uz-x-picker');
    expect(wrapper.get('button[aria-haspopup="dialog"]').text()).toBe('sen 15 2026');
  });

  it('DateRangePicker names both months in Uzbek', () => {
    stubChromeUzbek();
    const range = { start: day('2026-09-15'), end: day('2026-11-20') };
    const wrapper = render(DateRangePicker, { defaultValue: range }, 'uz-x-range');
    expect(wrapper.get('button[aria-haspopup="dialog"]').text()).toBe('sen 15 2026 → noy 20 2026');
  });

  it('leaves the English text as `Intl` writes it', () => {
    const wrapper = render(DatePicker, { defaultValue: day('2026-09-15') });
    expect(wrapper.get('button[aria-haspopup="dialog"]').text()).toBe('Sep 15, 2026');
  });
});
