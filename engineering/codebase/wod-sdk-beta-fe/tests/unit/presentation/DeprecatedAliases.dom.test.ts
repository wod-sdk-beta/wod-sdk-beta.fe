import { afterEach, describe, expect, it } from 'vitest';
import type { Component } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import Pagination from '@src/presentation/nav/pagination/Pagination.vue';
import InlineLayout from '@src/presentation/layout/inlineLayout/InlineLayout.vue';
import Section from '@src/presentation/layout/section/Section.vue';
import Navbar from '@src/presentation/layout/navbar/Navbar.vue';
import PricingCard from '@src/presentation/display/pricingCard/PricingCard.vue';
import ControlGroupField from '@src/presentation/forms/controlGroupField/ControlGroupField.vue';
import OptionTileGroupField from '@src/presentation/forms/optionTileGroupField/OptionTileGroupField.vue';
import DateInput from '@src/presentation/forms/dateInput/DateInput.vue';
import TimeInput from '@src/presentation/forms/timeInput/TimeInput.vue';
import DateTimeInput from '@src/presentation/forms/dateTimeInput/DateTimeInput.vue';

/*
 * Restored in F5 P11 after P9 deleted `DeprecatedFlagAliases.dom.test.ts` along with the overlay aliases; the
 * eleven aliases left are covered again. S8 renamed every unprefixed boolean prop to the `is*` / `has*` / `can*` /
 * `show*` vocabulary and kept the old name one release as a deprecated alias. Each case renders the component under the
 * old name and under the new one and expects identical markup — and a different render from the default, so no case
 * passes vacuously. When both names are set, the prefixed one wins.
 */

const wrappers: VueWrapper[] = [];

afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount());
});

/** Renders a component and replaces generated ids, which differ per mount, with stable placeholders. */
function render(component: Component, props: Record<string, unknown>): string {
  const wrapper = mount(component, { props, slots: { default: () => 'Body' } });
  wrappers.push(wrapper);
  const html = wrapper.html();
  const ids = [...html.matchAll(/\bid="([^"]+)"/gu)].map((match) => match[1]!);
  return ids.reduce((text, id, index) => text.replaceAll(id, `id-${index}`), html);
}

interface AliasCase {
  readonly name: string;
  readonly component: Component;
  readonly base: Record<string, unknown>;
  readonly legacy: Record<string, unknown>;
  readonly current: Record<string, unknown>;
  /** The prefixed name set to its default: the value that must beat the deprecated alias when both are given. */
  readonly reverted: Record<string, unknown>;
}

const Cases: ReadonlyArray<AliasCase> = [
  {
    name: 'Pagination hideFirstLast',
    component: Pagination,
    base: { page: 3, total: 10 },
    legacy: { hideFirstLast: true },
    current: { showFirstLast: false },
    reverted: { showFirstLast: true },
  },
  {
    name: 'InlineLayout wrap',
    component: InlineLayout,
    base: {},
    legacy: { wrap: false },
    current: { canWrap: false },
    reverted: { canWrap: true },
  },
  {
    name: 'Section bleed',
    component: Section,
    base: {},
    legacy: { bleed: true },
    current: { isFullBleed: true },
    reverted: { isFullBleed: false },
  },
  {
    name: 'Navbar sticky',
    component: Navbar,
    base: {},
    legacy: { sticky: true },
    current: { isSticky: true },
    reverted: { isSticky: false },
  },
  {
    name: 'Navbar bordered',
    component: Navbar,
    base: {},
    legacy: { bordered: false },
    current: { hasBorder: false },
    reverted: { hasBorder: true },
  },
  {
    name: 'PricingCard featured',
    component: PricingCard,
    base: { name: 'Pro', price: '$9', features: ['Sync'] },
    legacy: { featured: true },
    current: { isFeatured: true },
    reverted: { isFeatured: false },
  },
  {
    name: 'ControlGroupField divided',
    component: ControlGroupField,
    base: { label: 'Size' },
    legacy: { divided: false },
    current: { hasDivider: false },
    reverted: { hasDivider: true },
  },
  {
    name: 'OptionTileGroupField wrap',
    component: OptionTileGroupField,
    base: { label: 'Plan' },
    legacy: { wrap: true },
    current: { canWrap: true },
    reverted: { canWrap: false },
  },
  {
    name: 'DateInput native',
    component: DateInput,
    base: {},
    legacy: { native: true },
    current: { isNative: true },
    reverted: { isNative: false },
  },
  {
    name: 'TimeInput native',
    component: TimeInput,
    base: {},
    legacy: { native: true },
    current: { isNative: true },
    reverted: { isNative: false },
  },
  {
    name: 'DateTimeInput native',
    component: DateTimeInput,
    base: {},
    legacy: { native: true },
    current: { isNative: true },
    reverted: { isNative: false },
  },
];

describe('deprecated boolean prop aliases', () => {
  it.each(Cases)('$name renders like its prefixed replacement', ({ component, base, legacy, current }) => {
    const underLegacy = render(component, { ...base, ...legacy });
    expect(underLegacy).toBe(render(component, { ...base, ...current }));
    expect(underLegacy).not.toBe(render(component, base));
  });

  it.each(Cases)('$name lets the prefixed name win when both are set', ({ component, base, legacy, reverted }) => {
    const both = render(component, { ...base, ...legacy, ...reverted });
    expect(both).toBe(render(component, { ...base, ...reverted }));
    expect(both).not.toBe(render(component, { ...base, ...legacy }));
  });
});
