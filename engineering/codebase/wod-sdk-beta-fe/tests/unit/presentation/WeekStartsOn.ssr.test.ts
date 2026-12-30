import { describe, expect, it } from 'vitest';
import { createSSRApp, h, type Component } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { Temporal } from 'temporal-polyfill';
import { LocaleProvider } from '@src/foundation/i18n';
import EventCalendarViewer from '@src/presentation/display/eventCalendarViewer/EventCalendarViewer.vue';
import HeatmapCalendarGrid from '@src/presentation/display/heatmapCalendarGrid/HeatmapCalendarGrid.vue';
import { CalendarPicker, RangeCalendarPicker } from '@src/presentation/forms';

/* The server draws the week of the locale it is given, with no `window` to ask. */

function render(component: Component, props: Record<string, unknown>, locale: string): Promise<string> {
  const app = createSSRApp({ render: () => h(LocaleProvider, { locale }, { default: () => h(component, props) }) });
  return renderToString(app);
}

/** The month grid's first cell. */
const firstCell = (html: string): string | undefined => /data-date="([^"]+)"/.exec(html)?.[1];

const picked = { defaultMonth: Temporal.PlainDate.from('2026-09-01') };

describe('week start on the server', () => {
  it.each([
    ['CalendarPicker', CalendarPicker],
    ['RangeCalendarPicker', RangeCalendarPicker],
  ])('%s draws Sunday first in en and Monday first in ru and uz', async (_name, component) => {
    expect(firstCell(await render(component, picked, 'en'))).toBe('2026-08-30');
    expect(firstCell(await render(component, picked, 'ru'))).toBe('2026-08-31');
    expect(firstCell(await render(component, picked, 'uz'))).toBe('2026-08-31');
    expect(firstCell(await render(component, { ...picked, weekStartsOn: 6 }, 'uz'))).toBe('2026-08-29');
  });

  it('EventCalendarViewer heads the month grid by the locale', async () => {
    const props = { events: [], date: Temporal.ZonedDateTime.from('2026-11-20T12:00[UTC]') };
    const first = async (locale: string): Promise<string | undefined> =>
      /aria-label="([^"]*2026[^"]*)"/.exec(await render(EventCalendarViewer, props, locale))?.[1];
    expect(await first('en')).toBe('Nov 1, 2026');
    expect(await first('ru')).toContain('26 окт');
  });

  it('HeatmapCalendarGrid places the first day in the row of the locale', async () => {
    const props = {
      cells: [],
      from: Temporal.PlainDate.from('2026-11-02'),
      to: Temporal.PlainDate.from('2026-11-28'),
    };
    const row = async (locale: string): Promise<string | undefined> =>
      /data-date="2026-11-02"[^>]*grid-row:\s*(\d)/.exec(await render(HeatmapCalendarGrid, props, locale))?.[1];
    expect(await row('en')).toBe('3');
    expect(await row('uz')).toBe('2');
  });
});
