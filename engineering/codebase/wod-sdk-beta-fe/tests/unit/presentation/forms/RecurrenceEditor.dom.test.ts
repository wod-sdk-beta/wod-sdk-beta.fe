import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { Temporal } from 'temporal-polyfill';
import { Weekday } from '@src/foundation/datetime';
import { LocaleProvider } from '@src/foundation/i18n';
import { Field, RecurrenceEditor, RecurrenceFreq, type RecurrenceRule } from '@src/presentation/forms';
import { settle } from '../../../support/Async';

const date = (text: string) => Temporal.PlainDate.from(text);

function mountEditor(props: Record<string, unknown> = {}): VueWrapper {
  return mount(RecurrenceEditor, { props: { from: date('2026-01-31'), ...props }, attachTo: document.body });
}

/** The dates the preview lists. */
const preview = (wrapper: VueWrapper): Array<string> => wrapper.findAll('li').map((item) => item.text());

const lastRule = (wrapper: VueWrapper) => wrapper.emitted('update:modelValue')?.at(-1)?.[0] as RecurrenceRule;

describe('RecurrenceEditor preview', () => {
  it('skips the months without day 31', () => {
    const modelValue = { freq: RecurrenceFreq.Monthly, interval: 1, byMonthDay: 31 };
    expect(preview(mountEditor({ modelValue, previewCount: 4 }))).toEqual([
      'Jan 31, 2026',
      'Mar 31, 2026',
      'May 31, 2026',
      'Jul 31, 2026',
    ]);
  });

  it('lists the first date the rule lands on, not the anchor it is counted from', () => {
    const modelValue = { freq: RecurrenceFreq.Monthly, interval: 1, byMonthDay: 15 };
    expect(preview(mountEditor({ modelValue, previewCount: 2 }))).toEqual(['Feb 15, 2026', 'Mar 15, 2026']);
  });
});

describe('RecurrenceEditor words', () => {
  /** Mounts an editor in a locale and hands it back. */
  function mountIn(locale: string, messages: Record<string, string>, props: Record<string, unknown> = {}): VueWrapper {
    const host = mount({
      render: () =>
        h(LocaleProvider, { locale, messages }, () => h(RecurrenceEditor, { from: date('2026-01-31'), ...props })),
    });
    return host.getComponent(RecurrenceEditor) as unknown as VueWrapper;
  }
  const periods = (wrapper: VueWrapper) => wrapper.findAll('select option').map((option) => option.text());
  const days = (wrapper: VueWrapper) => wrapper.findAll('[role=checkbox]').map((day) => day.attributes('aria-label'));

  it.each([
    [1, ['day', 'week', 'month', 'year']],
    [2, ['days', 'weeks', 'months', 'years']],
  ])('counts the period in English after %i', (interval, words) => {
    expect(periods(mountEditor({ modelValue: { freq: RecurrenceFreq.Daily, interval } }))).toEqual(words);
  });

  it.each([
    [1, 'неделю'],
    [2, 'недели'],
    [5, 'недель'],
    [21, 'неделю'],
  ])('takes a third form where a language has one: %i %s', (interval, word) => {
    const messages = {
      'RecurrenceEditor.week': 'неделю',
      'RecurrenceEditor.weeksFew': 'недели',
      'RecurrenceEditor.weeks': 'недель',
    };
    expect(periods(mountIn('ru', messages, { modelValue: { freq: RecurrenceFreq.Weekly, interval } }))[1]).toBe(word);
  });

  it('counts its occurrences', () => {
    const rule = (count: number) => ({ freq: RecurrenceFreq.Daily, interval: 1, count });
    expect(mountEditor({ modelValue: rule(1) }).text()).toMatch(/occurrence(?!s)/);
    expect(mountEditor({ modelValue: rule(2) }).text()).toContain('occurrences');
  });

  it('writes the dates and names the days in the language of the page', () => {
    const daily = { modelValue: { freq: RecurrenceFreq.Daily, interval: 1 }, previewCount: 1 };
    expect(preview(mountIn('ru', {}, daily))[0]).toMatch(/^31 янв\.? 2026/);
    expect(preview(mountIn('uz', {}, daily))[0]).toContain('yan');
    expect(days(mountIn('uz', {}))[0]).toBe('dushanba');
  });

  it.each([
    ['en', undefined, 'Sunday'],
    ['en-GB', undefined, 'Monday'],
    ['ru', undefined, 'понедельник'],
    ['uz', undefined, 'dushanba'],
    ['en', Weekday.Saturday, 'Saturday'],
  ])('starts the week of %s, asked for %s, on %s', (locale, weekStartsOn, first) => {
    const order = days(mountIn(locale, {}, { weekStartsOn }));
    expect(order[0]).toBe(first);
    expect(new Set(order).size).toBe(7);
  });
});

describe('RecurrenceEditor editing', () => {
  it('writes the day it shows into the rule when the frequency turns monthly', async () => {
    const wrapper = mountEditor({ name: 'repeat', from: date('2026-01-20') });
    await wrapper.get('select').setValue(RecurrenceFreq.Monthly);
    expect(lastRule(wrapper)).toMatchObject({ freq: 'MONTHLY', byMonthDay: 20 });
    expect(wrapper.get<HTMLInputElement>('input[name=repeat]').element.value).toBe('RRULE:FREQ=MONTHLY;BYMONTHDAY=20');
  });

  it('submits the shown day of a monthly rule that names none', () => {
    const modelValue = { freq: RecurrenceFreq.Monthly, interval: 1 };
    const wrapper = mountEditor({ name: 'repeat', modelValue });
    expect(wrapper.get<HTMLInputElement>('input[name=repeat]').element.value).toContain('BYMONTHDAY=31');
  });

  it.each([
    ['2.5', 2],
    ['4000', 999],
    ['-3', 1],
  ])('takes "%s" as a whole interval of %i', async (typed, interval) => {
    const wrapper = mountEditor({ defaultValue: { freq: RecurrenceFreq.Daily, interval: 7 } });
    await wrapper.get('input[type=number]').setValue(typed);
    expect(lastRule(wrapper).interval).toBe(interval);
  });

  it('lets a number be retyped, and shows its own again in a box left empty', async () => {
    const wrapper = mountEditor({ defaultValue: { freq: RecurrenceFreq.Daily, interval: 7 } });
    const box = wrapper.get<HTMLInputElement>('input[type=number]');
    await box.setValue('');
    expect(box.element.value).toBe('');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    await box.trigger('blur');
    expect(box.element.value).toBe('7');
    await box.setValue('7');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it.each([
    ['disabled', { isDisabled: true }],
    ['read-only', { isReadOnly: true }],
  ])('changes nothing in a %s Field, and its frequency list cannot open', async (_name, flags) => {
    const wrapper = mount({ render: () => h(Field, { label: 'Repeat', ...flags }, () => h(RecurrenceEditor)) });
    await settle();
    const editor = wrapper.getComponent(RecurrenceEditor);
    const select = editor.get<HTMLSelectElement>('select').element;
    expect(select.disabled).toBe(true);
    select.value = RecurrenceFreq.Daily;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    const interval = editor.get<HTMLInputElement>('input[type=number]').element;
    interval.value = '3';
    interval.dispatchEvent(new Event('input', { bubbles: true }));
    for (const day of editor.findAll('[role=checkbox]')) (day.element as HTMLElement).click();
    expect(editor.emitted('update:modelValue')).toBeUndefined();
  });

  it('keeps the end choice of two unnamed editors apart', () => {
    const pair = mount({ render: () => [h(RecurrenceEditor), h(RecurrenceEditor)] });
    const names = pair.findAll('input[type=radio]').map((radio) => radio.attributes('name'));
    expect(names).toHaveLength(6);
    expect(new Set(names).size).toBe(2);
  });

  it('marks the group invalid in a way its role allows, and describes it as read-only', async () => {
    const wrapper = mount(
      {
        render: () => h(Field, { label: 'Repeat', error: 'Pick a day', isReadOnly: true }, () => h(RecurrenceEditor)),
      },
      { attachTo: document.body },
    );
    await settle();
    const group = wrapper.getComponent(RecurrenceEditor).element as HTMLElement;
    expect(group.hasAttribute('aria-invalid')).toBe(false);
    expect(group.hasAttribute('data-invalid')).toBe(true);
    const texts = group
      .getAttribute('aria-describedby')!
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent);
    expect(texts.join(' ')).toContain('Read only');
  });
});
