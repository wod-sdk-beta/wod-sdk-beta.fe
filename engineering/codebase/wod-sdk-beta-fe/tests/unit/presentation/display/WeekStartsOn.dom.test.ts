import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { Temporal } from 'temporal-polyfill';
import { Weekday } from '@src/foundation/datetime/Weekday';
import { LocaleProvider } from '@src/foundation/i18n';
import EventCalendarViewer from '@src/presentation/display/eventCalendarViewer/EventCalendarViewer.vue';
import HeatmapCalendarGrid from '@src/presentation/display/heatmapCalendarGrid/HeatmapCalendarGrid.vue';
import { settle } from '../../../support/Async';

/* The first weekday of the event calendar and the activity grid: the locale's, or `weekStartsOn`. */

/** 20 November 2026 is a Friday. */
const focus = Temporal.ZonedDateTime.from('2026-11-20T12:00[UTC]');

function mountViewer(locale: string, props: Record<string, unknown>): VueWrapper {
  return mount(LocaleProvider, {
    props: { locale },
    slots: { default: () => h(EventCalendarViewer, { events: [], date: focus, ...props }) },
  });
}

/** A weekday's short name as the runtime writes it. */
const short = (locale: string, date: string): string =>
  new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));

describe('EventCalendarViewer', () => {
  /* 1 November 2026 is a Sunday, so the month grid opens on 26 October from Monday and on 1 November from Sunday. */
  it.each([
    ['en', undefined, '2026-11-01', 'Nov 15 – Nov 21, 2026'],
    ['ru', undefined, '2026-10-26', undefined],
    ['en', Weekday.Monday, '2026-10-26', 'Nov 16 – Nov 22, 2026'],
    ['ru', Weekday.Sunday, '2026-11-01', undefined],
    ['en', Weekday.Saturday, '2026-10-31', 'Nov 14 – Nov 20, 2026'],
    ['en', Weekday.Thursday, '2026-10-29', 'Nov 19 – Nov 25, 2026'],
  ])('in %s with weekStartsOn %s opens the month on %s', (locale, weekStartsOn, first, week) => {
    const viewer = mountViewer(locale, { view: 'month', weekStartsOn });
    const headers = viewer.findAll('.uppercase').map((header) => header.text());
    expect(headers[0]).toBe(short(locale, first));
    const firstDate = new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${first}T00:00:00Z`));
    expect(viewer.find('button[aria-label*="2026"]').attributes('aria-label')).toBe(firstDate);
    if (week) expect(mountViewer(locale, { view: 'week', weekStartsOn }).get('h3').text()).toBe(week);
  });

  it('starts the year view mini months on the locale day', () => {
    const initials = (locale: string): string =>
      mountViewer(locale, { view: 'year' })
        .get('section')
        .findAll('span[aria-hidden="true"]')
        .slice(0, 7)
        .map((initial) => initial.text().toLowerCase())
        .join(' ');
    expect(initials('en')).toBe('s m t w t f s');
    expect(initials('ru')).toBe('п в с ч п с в');
  });

  it('follows a locale that changes after the mount', async () => {
    const viewer = mountViewer('en', { view: 'month' });
    const first = (): string => viewer.findAll('.uppercase')[0]!.text();
    expect(first()).toBe('Sun');
    await viewer.setProps({ locale: 'en-GB' });
    expect(first()).toBe('Mon');
  });
});

describe('HeatmapCalendarGrid', () => {
  /* Monday 2 November to Saturday 28 November 2026. */
  const range = { from: Temporal.PlainDate.from('2026-11-02'), to: Temporal.PlainDate.from('2026-11-28') };

  async function mountGrid(locale: string, weekStartsOn?: Weekday): Promise<VueWrapper> {
    const wrapper = mount(LocaleProvider, {
      props: { locale },
      slots: { default: () => h(HeatmapCalendarGrid, { cells: [], ...range, weekStartsOn }) },
      attachTo: document.body,
    });
    await settle();
    return wrapper;
  }

  /** The grid row of the first day drawn, a Monday; row 2 is the top of a column. */
  const mondayRow = (wrapper: VueWrapper): string =>
    wrapper.get<HTMLElement>('[data-date="2026-11-02"]').element.style.gridRow;

  const rowLabels = (wrapper: VueWrapper): Array<string> =>
    wrapper
      .findAll('[role="group"] > span')
      .slice(-7)
      .map((label) => label.text());

  it('starts its columns on the first day of the locale', async () => {
    const sunday = await mountGrid('en');
    expect(mondayRow(sunday)).toBe('3');
    expect(rowLabels(sunday)).toEqual(['Sun', '', 'Tue', '', 'Thu', '', 'Sat']);

    const monday = await mountGrid('ru');
    expect(mondayRow(monday)).toBe('2');
    expect(rowLabels(monday)[0]).toBe(short('ru', '2026-11-02'));
  });

  it('starts them on `weekStartsOn`, any of the seven days', async () => {
    const wrapper = await mountGrid('en', Weekday.Wednesday);
    expect(mondayRow(wrapper)).toBe('7');
    expect(rowLabels(wrapper)).toEqual(['Wed', '', 'Fri', '', 'Sun', '', 'Tue']);
  });

  it('moves a day down a column and a week across, from any first day', async () => {
    const wrapper = await mountGrid('en', Weekday.Saturday);
    const press = async (date: string, key: string): Promise<string | null | undefined> => {
      wrapper.get<HTMLElement>(`[data-date="${date}"]`).element.focus();
      await wrapper.get(`[data-date="${date}"]`).trigger('keydown', { key });
      await settle();
      return document.activeElement?.getAttribute('data-date');
    };
    expect(await press('2026-11-13', 'ArrowDown')).toBe('2026-11-14');
    expect(await press('2026-11-14', 'ArrowRight')).toBe('2026-11-21');
    expect(await press('2026-11-14', 'Home')).toBe('2026-11-02');
    expect(await press('2026-11-14', 'End')).toBe('2026-11-28');
  });
});
