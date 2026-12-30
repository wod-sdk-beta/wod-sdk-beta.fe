import { describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type Component } from 'vue';
import { Temporal } from 'temporal-polyfill';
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
import TimeColumns from '@src/presentation/forms/TimeColumns.vue';
import { settle } from '../../../support/Async';

/* The date and time family: how each control takes part in its `Field` and its form. */

const Typed = 'input[type=text]';
const Trigger = 'button[aria-haspopup="dialog"]';
const Clear = 'button[aria-label="Clear selection"]';

type Case = readonly [name: string, component: Component, target: string];

const typedInputs: ReadonlyArray<Case> = [
  ['DateInput', DateInput, Typed],
  ['TimeInput', TimeInput, Typed],
  ['DateTimeInput', DateTimeInput, Typed],
];

const pickers: ReadonlyArray<Case> = [
  ['DatePicker', DatePicker, Trigger],
  ['TimePicker', TimePicker, Trigger],
  ['DateRangePicker', DateRangePicker, Trigger],
  ['MonthPicker', MonthPicker, Trigger],
  ['YearPicker', YearPicker, Trigger],
];

const calendars: ReadonlyArray<Case> = [
  ['CalendarPicker', CalendarPicker, '[role=group]'],
  ['RangeCalendarPicker', RangeCalendarPicker, '[role=group]'],
];

const day = (date: string): Temporal.PlainDate => Temporal.PlainDate.from(date);

/** A picked value per picker, with what the form then submits. */
const picked: ReadonlyArray<readonly [name: string, component: Component, value: unknown]> = [
  ['DatePicker', DatePicker, day('2026-03-04')],
  ['TimePicker', TimePicker, Temporal.PlainTime.from('09:30')],
  ['DateRangePicker', DateRangePicker, { start: day('2026-03-04'), end: day('2026-03-08') }],
  ['MonthPicker', MonthPicker, Temporal.PlainYearMonth.from('2026-03')],
  ['YearPicker', YearPicker, 2026],
];

async function render(component: Component, props: Record<string, unknown> = {}): Promise<VueWrapper> {
  const wrapper = mount({ render: () => h('form', [h(component, props)]) }, { attachTo: document.body });
  await settle();
  return wrapper;
}

async function inField(
  field: Record<string, unknown>,
  component: Component,
  props: Record<string, unknown> = {},
): Promise<VueWrapper> {
  const wrapper = mount(
    { render: () => h('form', [h(Field, { label: 'When', ...field }, () => h(component, props))]) },
    { attachTo: document.body },
  );
  await settle();
  return wrapper;
}

/** The texts of the elements an `aria-describedby` points at. */
function descriptions(element: Element): Array<string> {
  return (element.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent?.trim() ?? `missing #${id}`);
}

function submitted(wrapper: VueWrapper): Array<[string, unknown]> {
  return [...new FormData(wrapper.get('form').element as HTMLFormElement)];
}

describe('date controls in a Field', () => {
  it.each(typedInputs)('%s takes isInvalid without a Field', async (_name, component, target) => {
    const wrapper = await render(component, { isInvalid: true });

    expect(wrapper.get(target).attributes('aria-invalid')).toBe('true');
  });

  it.each([...typedInputs, ...pickers, ...calendars])(
    '%s joins the caller description with the field messages',
    async (_name, component, target) => {
      const note = document.createElement('p');
      note.id = 'own-note';
      note.textContent = 'Own note';
      document.body.append(note);
      const wrapper = await inField({ helper: 'Field help' }, component, { 'aria-describedby': 'own-note' });

      expect(descriptions(wrapper.get(target).element)).toEqual(['Field help', 'Own note']);
    },
  );

  it.each(pickers)('%s describes itself as required, which a button cannot say', async (_name, component) => {
    const own = await render(component, { isRequired: true });
    const fromField = await inField({ isRequired: true }, component);

    expect(descriptions(own.get(Trigger).element)).toEqual(['Required']);
    expect(descriptions(fromField.get(Trigger).element)).toContain('Required');
    expect(own.get(Trigger).attributes('aria-required')).toBeUndefined();
  });

  it.each(calendars)('%s says a read-only field, which a group cannot', async (_name, component) => {
    const wrapper = await inField({ isReadOnly: true }, component);

    expect(descriptions(wrapper.get('[role=group]').element)).toEqual(['Read only']);
  });
});

describe('date pickers submit and clear', () => {
  it('submits an empty string from a named TimePicker with no pick', async () => {
    const wrapper = await render(TimePicker, { name: 'at' });

    expect(submitted(wrapper)).toEqual([['at', '']]);
  });

  it.each(picked)('%s clears its value from the trigger', async (_name, component, value) => {
    const wrapper = await render(component, { defaultValue: value, isClearable: true, name: 'when' });
    const changes = wrapper.findComponent(component);
    const shown = wrapper.get(Trigger).text();

    await wrapper.get(Clear).trigger('click');
    await settle();

    expect(changes.emitted('update:modelValue')).toEqual([[null]]);
    expect(wrapper.find(Clear).exists()).toBe(false);
    expect(wrapper.get(Trigger).text()).not.toBe(shown);
    expect(submitted(wrapper).map(([, entry]) => entry)).not.toContain(expect.stringMatching(/\d/));
    expect(document.activeElement).toBe(wrapper.get(Trigger).element);
  });

  it.each(picked)('%s offers no clear button unless asked, empty or locked', async (_name, component, value) => {
    for (const props of [
      { defaultValue: value },
      { isClearable: true },
      { defaultValue: value, isClearable: true, isDisabled: true },
      { defaultValue: value, isClearable: true, isReadOnly: true },
    ]) {
      const wrapper = await render(component, props);
      expect(wrapper.find(Clear).exists(), JSON.stringify(Object.keys(props))).toBe(false);
    }
  });

  it.each(picked)('%s names its clear button by clearLabel', async (_name, component, value) => {
    const wrapper = await render(component, { defaultValue: value, isClearable: true, clearLabel: 'Empty it' });

    expect(wrapper.find('button[aria-label="Empty it"]').exists()).toBe(true);
  });
});

describe('the month grid', () => {
  const tabStops = (wrapper: VueWrapper): Array<string> =>
    wrapper.findAll('[role=gridcell][tabindex="0"]').map((cell) => cell.attributes('data-date')!);

  it.each(calendars)('%s reads today once per render, not per cell', async (_name, component) => {
    const now = vi.spyOn(Temporal.Now, 'plainDateISO');

    await render(component);

    // Two seeds for the view and the focused day, then one for the grid.
    expect(now.mock.calls.length).toBeLessThanOrEqual(3);
  });

  it.each(calendars)('%s keeps one tab stop on a month without the focused day', async (_name, component) => {
    const wrapper = await render(component, { defaultMonth: day('2020-03-01') });
    expect(tabStops(wrapper)).toEqual(['2020-03-01']);

    await wrapper.get('[aria-label="Next month"]').trigger('click');
    expect(tabStops(wrapper)).toEqual(['2020-04-01']);
  });
});

describe('TimeColumns', () => {
  it('takes an attribute first given after mount', async () => {
    const wrapper = mount(TimeColumns, { props: { modelValue: null } });

    await wrapper.setProps({ title: 'Later' } as never);

    expect(wrapper.attributes('title')).toBe('Later');
  });
});
