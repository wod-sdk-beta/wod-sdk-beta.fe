import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { Calendar, House, Tag } from 'lucide-vue-next';
import { Icon, type IconAdapter } from '@src/foundation/icons';
import { InertPill, type InertPillProps } from '@src/presentation/display';
import '@src/index.css';

// Forced colours replace fills and borders with system colours, so the pill edge is not the one a reader sees.
const isForcedColors = matchMedia('(forced-colors: active)').matches;

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

/** The ink gaps of one pill, in CSS px. */
interface InkGaps {
  readonly iconSide: number;
  readonly textSide: number;
  readonly between: number;
}

/** Reads the drawn extent of an svg: the union of its shapes' boxes, mapped through its rect and `viewBox`. */
function inkExtent(svg: SVGSVGElement): { left: number; right: number } {
  const shapes = [...svg.querySelectorAll<SVGGraphicsElement>('path, rect, circle, ellipse, line, polyline, polygon')];
  const boxes = shapes.map((shape) => shape.getBBox());
  const minX = Math.min(...boxes.map((box) => box.x));
  const maxX = Math.max(...boxes.map((box) => box.x + box.width));
  const rect = svg.getBoundingClientRect();
  const viewBox = svg.viewBox.baseVal;
  const scale = rect.width / viewBox.width;
  return { left: rect.left + (minX - viewBox.x) * scale, right: rect.left + (maxX - viewBox.x) * scale };
}

/** Mounts one leading-icon pill and measures its ink gaps. */
function measure(props: InertPillProps & { class?: string }, icon: IconAdapter): InkGaps {
  wrapper = mount(
    { render: () => h(InertPill, props, { default: () => 'events', leading: () => h(Icon, { icon }) }) },
    { attachTo: document.body },
  );
  const pill = document.body.querySelector<HTMLElement>('[data-pill-leading]')!.parentElement!;
  const svg = pill.querySelector<SVGSVGElement>('[data-pill-leading] svg')!;
  const range = document.createRange();
  range.selectNodeContents(pill.querySelector('[data-pill-label]')!);
  const text = range.getBoundingClientRect();
  const box = pill.getBoundingClientRect();
  const style = getComputedStyle(pill);
  const ink = inkExtent(svg);
  return {
    iconSide: ink.left - (box.left + parseFloat(style.borderLeftWidth)),
    textSide: box.right - parseFloat(style.borderRightWidth) - text.right,
    between: text.left - ink.right,
  };
}

const icons = { Calendar, Tag, House } as const satisfies Record<string, IconAdapter>;
const sizes = ['sm', 'md', 'lg'] as const;
const variants = [
  { name: 'neutral', props: { variant: 'neutral' } },
  { name: 'tint outlined', props: { variant: 'tint', isOutlined: true } },
  { name: 'frost', props: { variant: 'frost' } },
] as const;

const cases = [
  ...sizes.flatMap((size) =>
    variants.flatMap((variant) =>
      Object.entries(icons).map(([iconName, icon]) => ({
        name: `${size} ${variant.name} ${iconName}`,
        props: { ...variant.props, size } as InertPillProps & { class?: string },
        icon,
      })),
    ),
  ),
  ...Object.entries(icons).map(([iconName, icon]) => ({
    name: `sm tint outlined px-2.5 ${iconName}`,
    props: { variant: 'tint', isOutlined: true, size: 'sm', class: 'px-2.5' } as InertPillProps & { class?: string },
    icon,
  })),
];

describe.skipIf(isForcedColors)('a pill with a leading icon', () => {
  it.each(cases)('balances the icon side against the text side: $name', ({ props, icon }) => {
    const gaps = measure(props, icon);
    const measured =
      `icon side ${gaps.iconSide.toFixed(2)}px, text side ${gaps.textSide.toFixed(2)}px, ` +
      `icon to text ${gaps.between.toFixed(2)}px`;

    expect(Math.abs(gaps.iconSide - gaps.textSide), measured).toBeLessThanOrEqual(1);
    expect(gaps.between, measured).toBeLessThan(gaps.iconSide);
  });
});
