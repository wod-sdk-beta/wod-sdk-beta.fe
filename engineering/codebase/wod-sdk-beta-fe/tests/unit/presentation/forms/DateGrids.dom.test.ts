import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type Component } from 'vue';
import { Temporal } from 'temporal-polyfill';
import { LocaleProvider } from '@src/foundation/i18n';
import {
  CalendarPicker,
  DateInput,
  DatePicker,
  DateRangePicker,
  DateTimeInput,
  Field,
  MonthPicker,
  RangeCalendarPicker,
  TimeInput,
  TimePicker,
  YearPicker,
} from '@src/presentation/forms';
import { settle } from '../../../support/Async';

/* What the calendars, the period grids and the time columns do inside the panel of a date control. */

const day = (date: string): Temporal.PlainDate => Temporal.PlainDate.from(date);
const texts = (values: ReadonlyArray<ReadonlyArray<unknown>> | undefined): Array<string> =>
  (values ?? []).map(([value]) => String(value));

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

function render(component: Component, props: Record<string, unknown> = {}, style?: string): VueWrapper {
  return mount({ render: () => h('div', { style }, [h(component, props)]) }, { attachTo: document.body });
}

/** Opens the panel of a control from its only panel button. */
async function open(wrapper: VueWrapper): Promise<HTMLElement> {
  const button = wrapper.get<HTMLButtonElement>('button[aria-haspopup="dialog"]').element;
  button.click();
  await settle();
  return button;
}

const cell = (date: string): HTMLElement => document.querySelector<HTMLElement>(`[data-date="${date}"]`)!;
const dialog = (): HTMLElement => document.querySelector<HTMLElement>('[role=dialog]')!;

async function press(key: string): Promise<void> {
  document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  await settle();
}

/** The accessible name of an element named by `aria-labelledby`, else by `aria-label`. */
function nameOf(element: Element): string | null | undefined {
  const id = element.getAttribute('aria-labelledby');
  return id ? document.getElementById(id)?.textContent?.trim() : element.getAttribute('aria-label');
}

describe('the grids in a right-to-left page', () => {
  it.each([
    ['CalendarPicker', CalendarPicker, { defaultValue: day('2026-09-15') }],
    ['RangeCalendarPicker', RangeCalendarPicker, { defaultMonth: day('2026-09-01'), defaultValue: null }],
  ] as const)('%s moves by the arrow that points at the day', async (_name, component, props) => {
    render(component, props, 'direction: rtl');
    cell('2026-09-15').focus();

    await press('ArrowLeft');
    expect(document.activeElement).toBe(cell('2026-09-16'));
    await press('ArrowRight');
    await press('ArrowRight');
    expect(document.activeElement).toBe(cell('2026-09-14'));
  });

  it('MonthPicker moves by the arrow that points at the month', async () => {
    document.body.style.direction = 'rtl';
    const wrapper = render(MonthPicker, { defaultValue: Temporal.PlainYearMonth.from('2026-05') });
    await open(wrapper);
    document.querySelector<HTMLElement>('[aria-label="May 2026"]')!.focus();

    await press('ArrowLeft');
    expect(document.activeElement!.getAttribute('aria-label')).toBe('June 2026');
    await press('ArrowRight');
    expect(document.activeElement!.getAttribute('aria-label')).toBe('May 2026');
    document.body.style.direction = '';
  });
});

describe('a pick that changes nothing', () => {
  it('CalendarPicker tells of the press and emits no update', async () => {
    const wrapper = mount(CalendarPicker, { props: { defaultValue: day('2026-09-15') }, attachTo: document.body });

    cell('2026-09-15').click();
    await settle();

    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(texts(wrapper.emitted('select'))).toEqual(['2026-09-15']);
  });

  it.each([
    ['DatePicker', DatePicker],
    ['DateInput', DateInput],
  ] as const)('%s closes on the day it already holds, with no update', async (_name, component) => {
    const wrapper = render(component, { defaultValue: day('2026-09-15') });
    const button = await open(wrapper);

    cell('2026-09-15').click();
    await settle();

    expect(wrapper.findComponent(component as Component).emitted('update:modelValue')).toBeUndefined();
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it.each([
    ['TimePicker', TimePicker, Temporal.PlainTime.from('09:30')],
    ['TimeInput', TimeInput, Temporal.PlainTime.from('09:30')],
    ['DateTimeInput', DateTimeInput, Temporal.PlainDateTime.from('2026-09-15T09:30')],
  ] as const)('%s emits no update for the hour it already holds', async (_name, component, value) => {
    const wrapper = render(component, { defaultValue: value });
    await open(wrapper);
    const hour = document.querySelector<HTMLElement>('[data-column=hour] [data-selected]')!;
    expect(hour.textContent!.trim()).toBe('09');

    hour.click();
    await settle();

    expect(wrapper.findComponent(component as Component).emitted('update:modelValue')).toBeUndefined();
  });
});

describe('DateTimeInput panel', () => {
  it('keeps the time when a day is picked and the day when a time is', async () => {
    const wrapper = render(DateTimeInput, { defaultValue: Temporal.PlainDateTime.from('2026-03-04T07:45') });
    const button = await open(wrapper);

    cell('2026-03-09').click();
    await settle();
    document.querySelectorAll<HTMLElement>('[data-column=hour] button')[18]!.click();
    await settle();

    expect(texts(wrapper.findComponent(DateTimeInput).emitted('update:modelValue'))).toEqual([
      '2026-03-09T07:45:00',
      '2026-03-09T18:45:00',
    ]);
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });
});

describe('the panel names itself', () => {
  const pickers = [
    ['DatePicker', DatePicker, 'Pick a date'],
    ['DateRangePicker', DateRangePicker, 'Pick a range'],
    ['TimePicker', TimePicker, 'Pick a time'],
    ['MonthPicker', MonthPicker, 'Pick a month'],
    ['YearPicker', YearPicker, 'Pick a year'],
  ] as const;

  it.each(pickers)('%s by its own name, else by what it asks for', async (_name, component, placeholder) => {
    const bare = render(component);
    await open(bare);
    expect(nameOf(dialog())).toBe(placeholder);
    bare.unmount();
    document.body.innerHTML = '';

    await open(render(component, { 'aria-label': 'Starts' }));
    expect(nameOf(dialog())).toBe('Starts');
  });

  it.each(pickers)('%s by the label of its Field', async (_name, component) => {
    const wrapper = mount(
      { render: () => h(Field, { label: 'Birthday' }, () => h(component as Component)) },
      { attachTo: document.body },
    );
    await open(wrapper);

    expect(nameOf(dialog())).toBe('Birthday');
  });

  it.each([
    ['DateInput', DateInput, 'Choose date'],
    ['TimeInput', TimeInput, 'Choose time'],
    ['DateTimeInput', DateTimeInput, 'Choose date and time'],
  ] as const)('%s by the button that opens it', async (_name, component, label) => {
    await open(render(component));

    expect(nameOf(dialog())).toBe(label);
  });
});

describe('what a screen reader hears in a month grid', () => {
  it('names a day by its whole date and marks today', () => {
    vi.spyOn(Temporal.Now, 'plainDateISO').mockReturnValue(day('2026-09-15'));
    render(CalendarPicker);

    expect(cell('2026-09-14').getAttribute('aria-label')).toBe('Monday, Sep 14, 2026');
    expect(cell('2026-09-14').textContent!.trim()).toBe('14');
    expect([...document.querySelectorAll('[aria-current=date]')]).toEqual([cell('2026-09-15')]);
  });

  it.each([
    ['CalendarPicker', CalendarPicker, 'Calendar', 'CalendarPicker.label'],
    ['RangeCalendarPicker', RangeCalendarPicker, 'Date range', 'RangeCalendarPicker.label'],
  ] as const)('names the grid of %s in the locale, or by the caller', (_name, component, english, key) => {
    const gridName = (wrapper: VueWrapper): string | undefined => wrapper.get('[role=grid]').attributes('aria-label');

    expect(gridName(render(component))).toBe(english);
    expect(gridName(render(component, { 'aria-label': 'Holidays' }))).toBe('Holidays');
    const translated = mount({
      render: () => h(LocaleProvider, { messages: { [key]: 'Kalender' } }, () => h(component as Component)),
    });
    expect(gridName(translated)).toBe('Kalender');
  });
});

describe('DateRangePicker', () => {
  it('stays open on the first day, closes on the second, and on a range picked anew', async () => {
    const wrapper = render(DateRangePicker);
    const button = await open(wrapper);
    /** Clicks a day of the shown month by its index and returns whether the panel stays open. */
    const pick = async (index: number): Promise<string | null> => {
      document.querySelectorAll<HTMLElement>('[data-date]:not([data-out-of-month])')[index]!.click();
      await settle();
      return button.getAttribute('aria-expanded');
    };

    expect([await pick(9), await pick(4)]).toEqual(['true', 'false']);
    await open(wrapper);
    expect([await pick(11), await pick(14)]).toEqual(['true', 'false']);
  });
});
