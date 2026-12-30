import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { server } from 'vitest/browser';
import { Temporal } from 'temporal-polyfill';
import { createLocaleFormatters, formatNumber, LocaleProvider } from '@src/foundation/i18n';
import { ExactNumber } from '@src/foundation/numbers';
import HeatmapCalendarGrid from '@src/presentation/display/heatmapCalendarGrid/HeatmapCalendarGrid.vue';

// Chromium carries no Uzbek data, where node and WebKit do: the words and marks expected here are what those write,
// in Chromium's order of the parts. Firefox and WebKit bring their own data, which the SDK leaves as it is.

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
});

const uzbek = createLocaleFormatters('uz');
/** A Tuesday. */
const moment = new Date(2026, 10, 3, 14, 5);

function exact(token: string): ExactNumber {
  const result = ExactNumber.parse(token);
  if (!result.ok) throw new Error('Invalid exact-number fixture.');
  return result.value;
}

describe.skipIf(server.browser !== 'chromium')('Uzbek where the runtime has no data', () => {
  it('writes numbers with the Uzbek marks', () => {
    expect(uzbek.number(1234567.5)).toBe('1\u00a0234\u00a0567,5');
    expect(formatNumber(1234567.5, 'uz-Latn-UZ')).toBe('1\u00a0234\u00a0567,5');
    expect(uzbek.percent(12.5)).toBe('1\u00a0250%');
    expect(uzbek.currency(1234.5, 'USD', { currencyDisplay: 'narrowSymbol' })).toBe('1\u00a0234,50\u00a0$');
    expect(uzbek.exactNumber(exact('1234567.5'))).toEqual({ ok: true, value: '1\u00a0234\u00a0567,5' });
    expect(uzbek.exactPercent(exact('12.5'))).toEqual({ ok: true, value: '1\u00a0250%' });
    expect(uzbek.relativeTime(-1200, 'day')).toBe('1\u00a0200 kun oldin');
  });

  it('borrows no Russian where the format writes words', () => {
    for (const options of [
      { notation: 'compact', compactDisplay: 'long' },
      { style: 'unit', unit: 'day', unitDisplay: 'long' },
      { style: 'currency', currency: 'USD', currencyDisplay: 'name' },
    ] as const) {
      expect(uzbek.number(1234567, options)).toBe(new Intl.NumberFormat('uz', options).format(1234567));
    }
  });

  it('writes the SDK month and weekday words in the order of the runtime', () => {
    expect(uzbek.date(moment)).toBe('2026 noy 3');
    expect(uzbek.date(moment, { dateStyle: 'long' })).toBe('2026 noyabr 3');
    expect(uzbek.date(moment, { dateStyle: 'full' })).toBe('2026 noyabr 3, seshanba');
    expect(uzbek.date(moment, { dateStyle: 'medium', timeStyle: 'short' })).toBe('2026 noy 3 14:05');
    expect(uzbek.date(moment, { month: 'long', year: 'numeric' })).toBe('2026 noyabr');
    expect(uzbek.date(moment, { dateStyle: 'short' })).toBe('2026-11-03');
  });

  it('names the days of a dated component', () => {
    const day = Temporal.PlainDate.from('2026-11-03');
    wrapper = mount(LocaleProvider, {
      props: { locale: 'uz' },
      slots: { default: () => h(HeatmapCalendarGrid, { cells: [], from: day, to: day }) },
      attachTo: document.body,
    });
    expect(wrapper.get('[data-date="2026-11-03"]').attributes('aria-label')).toBe('2026 noy 3, Se');
  });

  it('joins a list by va, and by commas in Cyrillic', () => {
    expect(uzbek.list(['a', 'b'])).toBe('a va b');
    expect(uzbek.list(['a', 'b', 'v'])).toBe('a, b va v');
    expect(uzbek.list(new Set(['a', 'b', 'v']), { style: 'narrow' })).toBe('a, b, v');
    expect(createLocaleFormatters('uz-Cyrl').list(['a', 'b', 'v'])).toBe('a, b, v');
    const either = { type: 'disjunction' } as const;
    expect(uzbek.list(['a', 'b'], either)).toBe(new Intl.ListFormat('uz', either).format(['a', 'b']));
  });
});
