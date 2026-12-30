import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, ref, type Component } from 'vue';
import { FormControlKey, type FormControlContextValue } from '@src/foundation/primitives';
import { CornerPosition } from '@src/foundation/styles';
import {
  CharacterCountCallout,
  FieldErrorCallout,
  MeterBar,
  PasswordStrengthCallout,
  PresenceIndicator,
  ProgressStepsIndicator,
  TrendIndicator,
} from '@src/presentation/feedback';
import { settle } from '../../../support/Async';
import { expectVueWarn } from '../../../support/FailOnVueWarn';

function render(component: unknown, props: Record<string, unknown>): VueWrapper {
  return mount(component as Component, { props });
}

describe('PasswordStrengthCallout', () => {
  function verdict(value: string, props: Record<string, unknown> = {}): { label: string; filled: number } {
    const wrapper = render(PasswordStrengthCallout, { value, ...props });
    return {
      label: wrapper.find('[aria-live]').exists() ? wrapper.get('[aria-live]').text() : '',
      filled: wrapper.findAll('[aria-hidden=true] > div').filter((bar) => !bar.classes().includes('bg-muted')).length,
    };
  }

  it.each([
    ['', '', 0],
    ['abc', 'Password strength: Too weak', 0],
    ['Aa1!xyz', 'Password strength: Weak', 1],
    ['password1', 'Password strength: Fair', 2],
    ['Password12', 'Password strength: Strong', 3],
    ['Tr0ub4dor&3xyz', 'Password strength: Excellent', 4],
  ])('rates %j', (value, label, filled) => {
    expect(verdict(value)).toEqual({ label, filled });
  });

  it('keeps short passwords weak however many character classes they mix', () => {
    expect(verdict('Ab1!').filled).toBe(1);
  });

  it('keeps one live region from the empty field on, so the first verdict is announced too', async () => {
    const wrapper = render(PasswordStrengthCallout, { value: '' });
    const live = wrapper.get('[aria-live=polite]');
    expect(live.text()).toBe('');
    await wrapper.setProps({ value: 'abc' });
    expect(live.text()).toBe('Password strength: Too weak');
    expect(wrapper.get('[aria-live=polite]').element).toBe(live.element);
  });

  it('takes a supplied score and still speaks a visually hidden verdict', () => {
    const wrapper = render(PasswordStrengthCallout, { value: 'x', score: 3, showLabel: false });
    const live = wrapper.get('[aria-live=polite]');
    expect(live.classes()).toContain('sr-only');
    expect(live.text()).toBe('Password strength: Strong');
  });
});

describe('CharacterCountCallout', () => {
  function live(wrapper: VueWrapper): string {
    return wrapper.get('[aria-live=polite]').text();
  }

  it('shows the count silently until the last tenth of the budget', () => {
    const calm = render(CharacterCountCallout, { value: 120, max: 280 });
    expect(calm.get('[aria-hidden=true]').text()).toBe('120 / 280');
    expect(live(calm)).toBe('');
    expect(live(render(CharacterCountCallout, { value: 262, max: 280 }))).toBe('18 characters left');
  });

  it('speaks and marks an overrun with the AA text token', () => {
    const over = render(CharacterCountCallout, { value: 285, max: 280, showMax: false });
    expect(over.get('[aria-hidden=true]').text()).toBe('285');
    expect(live(over)).toBe('5 characters over the limit');
    expect(over.classes()).toContain('text-destructive-soft-foreground');
  });
});

describe('FieldErrorCallout', () => {
  it('shows a message slot that arrives after mount, registers it with the field, and drops it again', async () => {
    const chrome: Array<string> = [];
    const field = {
      errorId: 'email-error',
      errors: [],
      isInvalid: true,
      registerChrome: (kind: string) => {
        chrome.push(kind);
        return () => chrome.splice(chrome.indexOf(kind), 1);
      },
    } as unknown as FormControlContextValue;
    const isFilled = ref(false);
    const wrapper = mount(
      defineComponent({
        render: () => h('div', [h(FieldErrorCallout, null, isFilled.value ? { default: () => 'Taken' } : {})]),
      }),
      { global: { provide: { [FormControlKey as symbol]: field } } },
    );
    await settle();
    expect(wrapper.find('p').exists()).toBe(false);

    isFilled.value = true;
    await settle();
    expect(wrapper.get('p').text()).toBe('Taken');
    expect(wrapper.get('p').attributes('id')).toBe('email-error');
    expect(chrome).toEqual(['error']);

    isFilled.value = false;
    await settle();
    expect(wrapper.find('p').exists()).toBe(false);
    expect(chrome).toEqual([]);
  });
});

describe('MeterBar', () => {
  it.each([
    [50, 'good', '50%, normal'],
    [80, 'warn', '80%, high'],
    [95, 'critical', '95%, critical'],
  ])('puts %i in the %s zone and says so', (value, zone, text) => {
    const meter = render(MeterBar, { value, label: 'Storage' }).get('[role=meter]');
    expect(meter.attributes('data-zone')).toBe(zone);
    expect(meter.attributes('aria-valuetext')).toBe(text);
    expect(meter.attributes('aria-label')).toBe('Storage');
  });

  it('honours custom thresholds and draws nothing for a scale-less max', () => {
    expect(
      render(MeterBar, { value: 40, thresholds: [30, 60] })
        .get('[role=meter]')
        .attributes('data-zone'),
    ).toBe('warn');
    const empty = render(MeterBar, { value: 5, max: 0 });
    expect((empty.get('[role=meter] > div').element as HTMLElement).style.width).toBe('0%');
  });
});

describe('PresenceIndicator', () => {
  it('places itself absolutely when given a `position`, and stays relative without one', () => {
    const placed = render(PresenceIndicator, { position: CornerPosition.BottomEnd }).classes();
    expect(placed).toContain('absolute');
    expect(placed).not.toContain('relative');
    expect(render(PresenceIndicator, {}).classes()).toContain('relative');
  });
});

describe('ProgressStepsIndicator', () => {
  it('marks the steps before `currentStep` complete and the one at it current', () => {
    const wrapper = render(ProgressStepsIndicator, { steps: ['Plan', 'Build', 'Ship'], currentStep: 1 });
    const markers = wrapper.findAll('li > span:first-child');
    expect(markers.map((marker) => marker.attributes('aria-current'))).toEqual([undefined, 'step', undefined]);
    expect(markers.map((marker) => marker.find('svg').exists())).toEqual([true, false, false]);
  });
});

describe('MeterBar label', () => {
  it('draws the label row with `showLabel`, and names the bare bar without it', () => {
    const shown = render(MeterBar, { value: 40, label: 'Disk', showLabel: true });
    expect(shown.text()).toContain('Disk');
    expect(shown.get('[role=meter]').attributes('aria-labelledby')).toBeDefined();
    expect(render(MeterBar, { value: 40, label: 'Disk' }).attributes('aria-label')).toBe('Disk');
  });
});

describe('TrendIndicator', () => {
  it.each([
    [{ value: 12 }, '+12%', 'text-success-soft-foreground'],
    [{ value: -4 }, '-4%', 'text-destructive-soft-foreground'],
    [{ value: 3, isLowerBetter: true }, '+3%', 'text-destructive-soft-foreground'],
    [{ value: 0 }, '0%', 'text-muted-foreground'],
  ])('reads %o as %s in its AA tone', (props, text, tone) => {
    const wrapper = render(TrendIndicator, props);
    expect(wrapper.text()).toBe(text);
    expect(wrapper.classes()).toContain(tone);
  });

  it('formats through a supplied formatter and a trailing label', () => {
    const wrapper = render(TrendIndicator, { value: 0.5, format: (value: number) => `${value} pts`, label: 'vs May' });
    expect(wrapper.text()).toContain('0.5 pts');
    expect(wrapper.get('.text-muted-foreground').text()).toBe('vs May');
  });

  it.each([Number.NaN, undefined])('draws a %s delta flat and muted, whichever way is better', (value) => {
    // An `undefined` delta also breaks the prop's type, which Vue reports.
    if (value === undefined) expectVueWarn(/type check failed for prop "value"/);
    for (const isLowerBetter of [false, true]) {
      const wrapper = render(TrendIndicator, { value, isLowerBetter });
      expect(wrapper.classes()).toContain('text-muted-foreground');
      expect(wrapper.get('svg').classes()).toContain('lucide-minus-icon');
    }
  });
});
