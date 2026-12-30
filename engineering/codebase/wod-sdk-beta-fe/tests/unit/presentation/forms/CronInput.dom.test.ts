import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import { settle } from '../../../support/Async';
import { LocaleProvider } from '@src/foundation/i18n';
import { CronInput, Field } from '@src/presentation/forms';

function describeCron(value: string): { preview: string; isInvalid: boolean } {
  const wrapper = mount(CronInput, { props: { modelValue: value } });
  return {
    preview: wrapper.find('[aria-live]').text(),
    isInvalid: wrapper.get('input').attributes('aria-invalid') === 'true',
  };
}

describe('CronInput preview', () => {
  it('leaves the reading out while `showPreview` is off', () => {
    const wrapper = mount(CronInput, { props: { modelValue: '* * * * *', showPreview: false } });

    expect(wrapper.find('[aria-live]').exists()).toBe(false);
    expect(wrapper.get('input').attributes('aria-describedby')).toBeUndefined();
  });

  it.each([
    ['*/15 * * * *', 'Every 15 minutes'],
    ['*/1 * * * *', 'Every minute'],
    ['0 */2 * * *', 'Every 2 hours'],
    ['0 */1 * * *', 'Every hour'],
    ['* */2 * * *', 'every minute · hour: every 2 hours'],
    ['0 * * * *', 'Every hour'],
    ['15 */1 * * *', 'minute: 15'],
    ['30 6 * * *', 'Every day at 06:30'],
    ['0 9 * * 1,3,5', 'At 09:00 on Monday, Wednesday, Friday'],
    ['0 9 * * 1-5', 'At 09:00 on Monday through Friday'],
    ['0 18 * * 7', 'At 18:00 on Sunday'],
    ['0 9 * * MON-fri', 'At 09:00 on Monday through Friday'],
    ['0 9 * * 1-3,sat', 'At 09:00 on Monday through Wednesday, Saturday'],
    ['* * * * *', 'Every minute'],
    ['0 0 1 1 *', 'minute: 0 · hour: 0 · day: 1 · month: January'],
    ['0 9-17/2 * JAN,JUL *', 'minute: 0 · hour: every 2 hours from 9 through 17 · month: January, July'],
    ['0 0 1 * 1', 'minute: 0 · hour: 0 · day: 1 or weekday: Monday'],
    ['0 0 1 * */2', 'minute: 0 · hour: 0 · day: 1 · weekday: every 2 weekdays'],
  ])('reads %s as "%s"', (value, preview) => {
    expect(describeCron(value)).toEqual({ preview, isInvalid: false });
  });

  it.each([
    ...['61 * * * *', '* 24 * * *', '* * 0 * *', '* * * 13 *', '* * * * 8', '5-1 * * * *', '*/0 * * * *'],
    ...['5/15 * * * *', '1-5/99 * * * *', '1,,2 * * * *', 'MON * * * *', '* * * MON *', '* * * * MO', '1- * * * *'],
  ])('flags %s', (value) => {
    expect(describeCron(value)).toEqual({ preview: 'Invalid cron expression.', isInvalid: true });
  });

  it.each([
    ['ru', '*/15 * * * *', 'Раз в 15 мин'],
    ['ru', '0 9 * * 1-5', 'В 09:00: понедельник – пятница'],
    ['uz', '0 6 * * *', 'Har kuni soat 06:00 da'],
    ['uz', '0 0 1 3 *', 'daqiqa: 0 · soat: 0 · kun: 1 · oy: Mart'],
  ])('reads in the language of the page: %s, %s', (locale, value, text) => {
    const messages = {
      ru: {
        'CronInput.minuteStep': 'раз в {count} мин',
        'CronInput.weeklyAt': 'в {time}: {days}',
        'CronInput.range': '{from} – {to}',
      },
      uz: {
        'CronInput.dailyAt': 'har kuni soat {time} da',
        'CronInput.minute': 'daqiqa: {value}',
        'CronInput.hour': 'soat: {value}',
        'CronInput.day': 'kun: {value}',
        'CronInput.month': 'oy: {value}',
      },
    }[locale] as unknown as Record<string, string>;
    const wrapper = mount({
      render: () => h(LocaleProvider, { locale, messages }, () => h(CronInput, { modelValue: value })),
    });
    expect(wrapper.get('[aria-live]').text()).toBe(text);
  });

  it('describes the input with the reading, beside what the Field says', async () => {
    const wrapper = mount(
      { render: () => h(Field, { label: 'Run', helper: 'In UTC' }, () => h(CronInput)) },
      { attachTo: document.body },
    );
    await settle();
    const ids = wrapper.get('input').attributes('aria-describedby')!.split(' ');
    const text = ids.map((id) => document.getElementById(id)?.textContent).join(' ');
    expect(text).toContain('In UTC');
    expect(text).toContain('Every 5 minutes');
  });

  it('asks for five fields, but leaves an empty field unflagged', () => {
    expect(describeCron('* * *').isInvalid).toBe(true);
    expect(describeCron('* * *').preview).toContain('5 fields');
    expect(describeCron('   ')).toEqual({ preview: '', isInvalid: false });
  });
});

describe('CronInput editing', () => {
  it('reports each edit and submits the raw expression', async () => {
    const wrapper = mount(CronInput, { props: { name: 'schedule' } });
    expect(wrapper.get<HTMLInputElement>('input[name=schedule]').element.value).toBe('*/5 * * * *');
    const input = wrapper.get<HTMLInputElement>('input[type=text]').element;
    input.value = '0 12 * * 1-5';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(wrapper.emitted('update:modelValue')).toEqual([['0 12 * * 1-5']]);
    expect(wrapper.find('[aria-live]').text()).toBe('At 12:00 on Monday through Friday');
    expect(wrapper.get<HTMLInputElement>('input[name=schedule]').element.value).toBe('0 12 * * 1-5');
  });

  it('holds a composition until it ends', async () => {
    const wrapper = mount(CronInput);
    const input = wrapper.get<HTMLInputElement>('input').element;
    input.value = '0 1';
    input.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    await nextTick();
    expect(wrapper.emitted('update:modelValue')).toEqual([['0 1']]);
  });

  it.each([
    ['disabled', { isDisabled: true }],
    ['read-only', { isReadOnly: true }],
  ])('changes nothing in a %s Field', (_name, flags) => {
    const wrapper = mount({ render: () => h(Field, { label: 'Schedule', ...flags }, () => h(CronInput)) });
    const input = wrapper.get<HTMLInputElement>('input').element;
    input.value = '0 1 * * *';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(wrapper.getComponent(CronInput).emitted('update:modelValue')).toBeUndefined();
  });

  it('takes an attribute that arrives after it is mounted', async () => {
    const wrapper = mount(
      { props: ['bag'], template: '<CronInput v-bind="bag" />', components: { CronInput } },
      {
        props: { bag: {} },
      },
    );
    await wrapper.setProps({ bag: { 'data-late': 'yes' } });
    expect(wrapper.get('input').attributes('data-late')).toBe('yes');
  });
});
