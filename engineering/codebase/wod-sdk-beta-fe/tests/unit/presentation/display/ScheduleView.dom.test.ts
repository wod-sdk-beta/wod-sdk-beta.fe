import { describe, expect, it } from 'vitest';
import { mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { Temporal } from 'temporal-polyfill';
import { LocaleProvider } from '@src/foundation/i18n';
import { ScheduleView, type ScheduleBooking, type ScheduleViewProps } from '@src/presentation/display';
import { expectVueWarn } from '../../../support/FailOnVueWarn';

const zoned = (text: string): Temporal.ZonedDateTime => Temporal.ZonedDateTime.from(text);
const at = (time: string): Temporal.ZonedDateTime => zoned(`2026-03-02T${time}[UTC]`);

const booking = (id: string, start: Temporal.ZonedDateTime, end: Temporal.ZonedDateTime): ScheduleBooking => ({
  id,
  resourceId: 'r1',
  start,
  end,
  label: id,
});

const resources = [{ id: 'r1', label: 'Room' }];

function schedule(props: Partial<ScheduleViewProps> & Record<string, unknown>): VueWrapper {
  return mount(ScheduleView, { props: { resources, bookings: [], date: at('00:00'), hourRange: [8, 12], ...props } });
}

/** The names of the drawn bookings, in order. */
const drawn = (wrapper: VueWrapper): Array<string | undefined> =>
  wrapper.findAll('button[aria-label^="Room"]').map((button) => button.attributes('aria-label'));

/** Where a block starts along the day and how much of it the block takes, as its style states them. */
function place(block: Omit<DOMWrapper<Element>, 'exists'>): readonly [string | undefined, string | undefined] {
  const style = block.attributes('style') ?? '';
  return [style.match(/inset-inline-start: ([^;]+)/)?.[1], style.match(/width: ([^;]+)/)?.[1]];
}

const placeOf = (wrapper: VueWrapper, name: string) => place(wrapper.get(`button[aria-label*="${name}"]`));

describe('ScheduleView words', () => {
  const props = {
    resources,
    bookings: [booking('Sync', at('14:00'), at('15:00'))],
    date: at('00:00'),
    hourRange: [13, 16],
    onSlotClick: () => undefined,
  };

  /** Mounts the schedule in German with the given messages. */
  const german = (messages: Record<string, string> = {}): VueWrapper =>
    mount(LocaleProvider, {
      props: { locale: 'de-DE', messages },
      slots: { default: () => h(ScheduleView, props as unknown as ScheduleViewProps) },
    });

  it('writes its date and times in the locale of the provider', () => {
    const wrapper = german();
    expect(wrapper.text()).toContain('Mo., 2. März');
    const block = wrapper.get('button[aria-label^="Room"]');
    expect(block.attributes('aria-label')).toBe('Room 14:00 – 15:00: Sync');
    expect(block.text()).toContain('14:00 – 15:00');
  });

  it('takes the empty slot name from the messages', () => {
    const wrapper = german({ 'ScheduleView.emptySlot': 'Frei um {time}' });
    expect(wrapper.find('button[aria-label="Frei um 13:00"]').exists()).toBe(true);
    expect(wrapper.find('button[aria-label^="Empty slot"]').exists()).toBe(false);
  });

  it('names a booking without a label by its id, the text it draws', () => {
    const wrapper = schedule({ bookings: [{ ...booking('b-7', at('09:00'), at('10:00')), label: undefined }] });
    expect(drawn(wrapper)).toEqual(['Room 09:00 AM – 10:00 AM: b-7']);
  });
});

describe('ScheduleView root', () => {
  it('is one element that takes the class and attributes of the caller', () => {
    const wrapper = schedule({ class: 'mine', 'data-room-plan': '' });
    expect(wrapper.element).toBe(wrapper.get('[role="group"]').element);
    expect(wrapper.classes()).toContain('mine');
    expect(wrapper.attributes('data-room-plan')).toBe('');
  });
});

describe('ScheduleView without bookings', () => {
  it('draws its rows while the bookings are not loaded yet', () => {
    expectVueWarn(/Missing required prop: "bookings"/);
    const wrapper = mount(ScheduleView, { props: { resources, date: at('00:00') } as unknown as ScheduleViewProps });
    expect(wrapper.text()).toContain('Room');
    expect(wrapper.findAll('button')).toHaveLength(0);
  });
});

describe('ScheduleView placement', () => {
  it('writes a booking in the zone it is placed in: the zone of the day', () => {
    // 14:00 in Tashkent is 09:00 UTC, one hour into a grid of four.
    const wrapper = schedule({
      bookings: [booking('Call', zoned('2026-03-02T14:00[Asia/Tashkent]'), zoned('2026-03-02T15:00[Asia/Tashkent]'))],
    });
    expect(drawn(wrapper)).toEqual(['Room 09:00 AM – 10:00 AM: Call']);
    expect(wrapper.get('button[aria-label^="Room"]').text()).toContain('09:00 AM – 10:00 AM');
    expect(placeOf(wrapper, 'Call')).toEqual(['25%', '25%']);
  });

  it('keeps only the visible part of a booking that runs past either edge', () => {
    const wrapper = schedule({
      bookings: [
        booking('Early', at('06:00'), at('09:00')),
        booking('Late', at('11:00'), at('14:00')),
        booking('Long', zoned('2026-03-01T20:00[UTC]'), zoned('2026-03-03T06:00[UTC]')),
      ],
    });
    expect(placeOf(wrapper, 'Early')).toEqual(['0%', '25%']);
    expect(placeOf(wrapper, 'Late')).toEqual(['75%', '25%']);
    expect(placeOf(wrapper, 'Long')).toEqual(['0%', '100%']);
    // The words keep the real times.
    expect(drawn(wrapper)[0]).toBe('Room 06:00 AM – 09:00 AM: Early');
  });

  it('draws no booking outside the hours of the day', () => {
    const wrapper = schedule({
      bookings: [
        booking('Before', at('06:00'), at('08:00')),
        booking('After', at('12:00'), at('13:00')),
        booking('Yesterday', zoned('2026-03-01T09:00[UTC]'), zoned('2026-03-01T10:00[UTC]')),
        booking('Tomorrow', zoned('2026-03-03T09:00[UTC]'), zoned('2026-03-03T10:00[UTC]')),
        booking('Shown', at('09:00'), at('09:00')),
      ],
    });
    expect(drawn(wrapper)).toEqual(['Room 09:00 AM – 09:00 AM: Shown']);
  });

  it.each([
    ['skips an hour', '2026-03-08'],
    ['repeats an hour', '2026-11-01'],
  ])('keeps a booking and a slot under their hour on a day that %s', async (_name, day) => {
    const wrapper = schedule({
      date: zoned(`${day}T12:00[America/New_York]`),
      hourRange: [0, 24],
      slotMinutes: 60,
      bookings: [booking('Shift', zoned(`${day}T09:00[America/New_York]`), zoned(`${day}T15:00[America/New_York]`))],
      onSlotClick: () => undefined,
    });
    expect(placeOf(wrapper, 'Shift')).toEqual(['37.5%', '25%']);
    await wrapper.findAll('button:not([aria-label^="Room"])')[9]!.trigger('click');
    const [, time] = wrapper.emitted('slot-click')![0] as [string, Temporal.ZonedDateTime];
    expect(time.toPlainDateTime().toString()).toBe(`${day}T09:00:00`);
  });

  it('gives the last slot only the minutes the day has left', () => {
    const wrapper = schedule({ hourRange: [13, 16], slotMinutes: 50, onSlotClick: () => undefined });
    const slots = wrapper.findAll('button');
    expect(slots).toHaveLength(4);
    expect(slots[0]!.element.parentElement!.style.gridTemplateColumns).toBe('repeat(3, 50fr) 30fr');
  });

  it.each([
    ['ends before it starts', [20, 8]],
    ['is longer than a day', [20, 45]],
    ['starts after the day', [24, 30]],
  ] as const)('draws the whole day for a range that %s', (_name, hourRange) => {
    const wrapper = schedule({ hourRange, bookings: [booking('Noon', at('12:00'), at('18:00'))] });
    expect(placeOf(wrapper, 'Noon')).toEqual(['50%', '25%']);
  });
});

describe('ScheduleView past midnight', () => {
  const next = (time: string): Temporal.ZonedDateTime => zoned(`2026-03-03T${time}[UTC]`);
  const hourHeads = (wrapper: VueWrapper): Array<string> =>
    wrapper.findAll('div.sticky .grid > div').map((head) => head.text());

  it('draws the hours and bookings of the next day for a range that ends after 24', () => {
    const wrapper = schedule({
      hourRange: [20, 28],
      bookings: [
        booking('Late', at('23:00'), next('01:00')),
        booking('Night', next('01:00'), next('02:00')),
        booking('SameDay', at('01:00'), at('02:00')),
        booking('Morning', next('04:00'), next('05:00')),
      ],
    });
    expect(hourHeads(wrapper)).toEqual(['20:00', '21:00', '22:00', '23:00', '00:00', '01:00', '02:00', '03:00']);
    expect(drawn(wrapper)).toHaveLength(2);
    expect(placeOf(wrapper, 'Late')).toEqual(['37.5%', '25%']);
    expect(placeOf(wrapper, 'Night')).toEqual(['62.5%', '12.5%']);
  });

  it('asks for a slot after midnight on the next day, also for a date of another calendar', async () => {
    const wrapper = schedule({
      date: at('00:00').withCalendar('gregory'),
      hourRange: [22, 26],
      slotMinutes: 60,
      bookings: [booking('Night', next('01:00'), next('02:00'))],
      onSlotClick: () => undefined,
    });
    expect(placeOf(wrapper, 'Night')).toEqual(['75%', '25%']);
    await wrapper.findAll('button:not([aria-label^="Room"])')[3]!.trigger('click');
    const [, time] = wrapper.emitted('slot-click')![0] as [string, Temporal.ZonedDateTime];
    expect(time.withCalendar('iso8601').toPlainDateTime().toString()).toBe('2026-03-03T01:00:00');
  });
});
